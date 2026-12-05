package writing

import (
	"context"
	"encoding/json"
	"io/fs"
	"reflect"
	"strings"
	"testing"

	"github.com/vale-cli/vale/v3/embedded"
)

func embeddedConsistencyRule(t testing.TB) (fs.FS, consistencyRule) {
	t.Helper()
	rules, err := fs.Sub(bundled, "styles")
	if err != nil {
		t.Fatal(err)
	}
	source, err := fs.ReadFile(rules, spellingConsistencyRule)
	if err != nil {
		t.Fatal(err)
	}
	rule, err := parseConsistencyRule(spellingConsistencyRule, source)
	if err != nil {
		t.Fatal(err)
	}
	return rules, rule
}

func encodedConsistency(t *testing.T, alerts []embedded.Alert) string {
	t.Helper()
	kept := []embedded.Alert{}
	for _, alert := range alerts {
		if alert.Check == "proselint.Spelling" {
			kept = append(kept, alert)
		}
	}
	data, err := json.Marshal(kept)
	if err != nil {
		t.Fatal(err)
	}
	return string(data)
}

// The note-wide comparison reports exactly what the embedded Vale rule reports
// when it is given the same text as one part.
func TestSpellingConsistencyMatchesEmbeddedValeOnOneText(t *testing.T) {
	rules, rule := embeddedConsistencyRule(t)
	vale, err := embedded.New(rules)
	if err != nil {
		t.Fatal(err)
	}
	for _, text := range []string{
		"",
		"The colour and the color.",
		"The color and the colour.",
		"Only colour here, and colour again.",
		"Only color here.\n\nAnd COLOR there.",
		"Colour here.\nThe color there and COLOR again and colour.\n",
		"One colour.\n\nTwo color.\n\nThree color.\n\nFour colour.\n",
		"learnt learned learnt",
		"The adviser met the advisor. The center and centre.\nWe organise, organised, organize and organized.",
		"orgaNIse OrGaNiZe",
		"Focussed. Focused! LABOUR? labor; Emphasise (emphasize) finalise/finalize recognise, recognize",
		"😀 é colour and color.",
		"😀 colour, color and color.",
		"é😀\ncafé color then colour",
		"Ünïcode colour then\n\n😀😀 and ç color",
		"the color.\r\nthe colour.\r\n",
		// Variants inside longer words, joined by word characters, or not words at all.
		"colourful colors discolor colour",
		"écolour colorç colour",
		"color_colour colour",
		"colour\u0301 color",
		"colour1 2color colour",
		"colour\u200dx color",
		"light-colour color",
		"colour's color.",
		// Case folding follows the engine's simple case folding.
		"organİse organize",
		"adviſer advisor",
		"organıse organize",
		"ORGANİZE organise",
		"\u212Aelvin colour color",
		"ADVISOR adviser",
	} {
		want, err := vale.Analyze(context.Background(), text)
		if err != nil {
			t.Fatal(err)
		}
		if got, expected := encodedConsistency(t, rule.alerts(text)), encodedConsistency(t, want); got != expected {
			t.Errorf("%q:\n got  %s\n want %s", text, got, expected)
		}
	}
	// Vale finds the last occurrence but then locates it by searching for its
	// text, and the search can land on an earlier copy: when the text before
	// it holds multi-byte characters (core.File.AddAlert counts the copies to
	// skip over a rune offset used as a byte offset), or when the last copy
	// follows a hyphen. The note-wide check names the occurrence it found.
	for _, tc := range []struct {
		text string
		span []int
	}{
		{"é😀\nnaïve colour, café color, color.", []int{27, 31}},
		{"light-color and color, colour, light-color", []int{38, 42}},
	} {
		want, err := vale.Analyze(context.Background(), tc.text)
		if err != nil {
			t.Fatal(err)
		}
		got := rule.alerts(tc.text)
		if len(got) != 1 || !reflect.DeepEqual(got[0].Span, tc.span) {
			t.Fatalf("%q: %+v", tc.text, got)
		}
		lines := strings.Split(tc.text, "\n")
		if line := []rune(lines[got[0].Line-1]); string(line[tc.span[0]-1:tc.span[1]]) != got[0].Match {
			t.Fatalf("%q: alert does not name its text: %+v", tc.text, got[0])
		}
		got[0].Span = nil
		vale := []embedded.Alert{}
		for _, alert := range want {
			if alert.Check == "proselint.Spelling" {
				alert.Span = nil
				vale = append(vale, alert)
			}
		}
		if encodedConsistency(t, got) != encodedConsistency(t, vale) {
			t.Fatalf("%q: %+v, Vale %+v", tc.text, got, vale)
		}
	}
}

func TestSpellingConsistencyRuleRefusesWhatItDoesNotReproduce(t *testing.T) {
	for _, source := range []string{
		"extends: existence\nmessage: m\nlevel: error\neither:\n  a: b\n",
		"extends: consistency\nmessage: m\nlevel: error\nnonword: true\neither:\n  a: b\n",
		"extends: consistency\nmessage: m\nlevel: error\nscope: sentence\neither:\n  a: b\n",
		"extends: consistency\nmessage: m\nlevel: error\neither:\n  'colou?r': color\n",
		"extends: consistency\nmessage: m\nlevel: error\nignorecase: true\neither:\n  a: b\n  B: c\n",
		"extends: consistency\nmessage: m\nlevel: fatal\neither:\n  a: b\n",
		"extends: consistency\nmessage: m\nlevel: error\n",
	} {
		if _, err := parseConsistencyRule("Test/Rule.yml", []byte(source)); err == nil {
			t.Errorf("accepted %q", source)
		}
	}
	rule, err := parseConsistencyRule("Test/Rule.yml", []byte("extends: consistency\nmessage: m\nlevel: warning\neither:\n  Grey: Gray\n"))
	if err != nil {
		t.Fatal(err)
	}
	// Without ignorecase the words keep their case.
	if got := rule.alerts("grey Grey gray Gray"); len(got) != 1 || got[0].Check != "Test.Rule" || got[0].Match != "Gray" || got[0].Severity != "warning" {
		t.Fatalf("%+v", got)
	}
	if got := rule.alerts("grey Gray"); len(got) != 0 {
		t.Fatalf("%+v", got)
	}
}

// The comparison runs on every scan of a long note, including after each edit.
func BenchmarkSpellingConsistencyLongNote(b *testing.B) {
	_, rule := embeddedConsistencyRule(b)
	paragraph := "The team met on Tuesday to plan the next release of the editor, café and naïve included.\nNobody expected the colour review to take the whole afternoon, yet it did.\n\n"
	text := strings.Repeat(paragraph, (300<<10)/len(paragraph)) + "The color changed.\n"
	b.SetBytes(int64(len(text)))
	for b.Loop() {
		if len(rule.alerts(text)) != 1 {
			b.Fatal("missing finding")
		}
	}
}
