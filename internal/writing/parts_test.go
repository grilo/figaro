package writing

import (
	"context"
	"errors"
	"fmt"
	"io/fs"
	"reflect"
	"strings"
	"testing"

	"github.com/vale-cli/vale/v3/embedded"
)

func TestAnalysisPartsSplitOnlyAfterBlankLinesAndKeepLineOffsets(t *testing.T) {
	text := "One é.\nTwo.\n\nThree 😀.\n\n\nFour.\n\n" + strings.Repeat("long ", 20) + "\n\nSix."
	for limit := 1; limit <= len(text)+1; limit++ {
		parts := analysisParts(text, limit)
		joined, line := "", 0
		for i, part := range parts {
			if part.line != line {
				t.Fatalf("limit %d part %d: line %d, want %d", limit, i, part.line, line)
			}
			if i < len(parts)-1 && !strings.HasSuffix(part.text, "\n\n") {
				t.Fatalf("limit %d part %d does not end after a blank line: %q", limit, i, part.text)
			}
			if len(part.text) > limit && strings.Contains(strings.TrimRight(part.text, "\n"), "\n\n") {
				t.Fatalf("limit %d part %d could have been split: %q", limit, i, part.text)
			}
			joined += part.text
			line += strings.Count(part.text, "\n")
		}
		if joined != text {
			t.Fatalf("limit %d lost text: %q", limit, joined)
		}
	}
	if parts := analysisParts("", 8); len(parts) != 1 || parts[0].text != "" {
		t.Fatalf("empty text: %+v", parts)
	}
}

func TestLongTextIsReviewedInPartsWithWholeTextLinesAndUnchangedPartsReused(t *testing.T) {
	block := func(n int) string {
		return fmt.Sprintf("Block %d.\n%s\n\n", n, strings.Repeat("x", analysisPartBytes/2))
	}
	reviewed := []string{}
	a := &grammarAnalyzer{review: func(_ context.Context, text string) ([]embedded.Alert, error) {
		reviewed = append(reviewed, text)
		return []embedded.Alert{{Check: "Test.Part", Match: text[:8], Line: 1, Span: []int{1, 8}}}, nil
	}}
	text := block(1) + block(2) + block(3) + block(4)
	got, err := a.Analyze(context.Background(), text)
	if err != nil || len(reviewed) < 2 || strings.Join(reviewed, "") != text {
		t.Fatalf("parts %d, %v", len(reviewed), err)
	}
	lines := strings.Split(text, "\n")
	for _, alert := range got {
		if !strings.HasPrefix(lines[alert.Line-1], "Block ") || !strings.HasPrefix(alert.Match, lines[alert.Line-1][:7]) {
			t.Fatalf("alert is not on its part's first line: %+v", alert)
		}
	}
	// Editing the last block reviews only the part that holds it.
	before := len(reviewed)
	edited := block(1) + block(2) + block(3) + strings.Replace(block(4), "Block 4", "Block 5", 1)
	again, err := a.Analyze(context.Background(), edited)
	if err != nil || len(reviewed) != before+1 || !strings.Contains(reviewed[before], "Block 5") {
		t.Fatalf("reviewed %d more parts, %v", len(reviewed)-before, err)
	}
	if len(again) != len(got) || !reflect.DeepEqual(again[:len(again)-1], got[:len(got)-1]) {
		t.Fatalf("reused alerts changed: %+v", again)
	}
	// A failed or cancelled scan returns nothing and keeps the earlier parts.
	failure := errors.New("part failed")
	a.review = func(context.Context, string) ([]embedded.Alert, error) { return nil, failure }
	if got, err := a.Analyze(context.Background(), text); got != nil || err != failure {
		t.Fatalf("partial result %v %v", got, err)
	}
	cancelled, cancel := context.WithCancel(context.Background())
	cancel()
	if got, err := a.Analyze(cancelled, edited); got != nil || err != context.Canceled {
		t.Fatalf("cancelled scan returned %v %v", got, err)
	}
	if again, err = a.Analyze(context.Background(), edited); err != nil || len(again) != len(got) {
		t.Fatalf("earlier parts were lost: %v", err)
	}
}

func spellingAlerts(alerts []embedded.Alert) []embedded.Alert {
	found := []embedded.Alert{}
	for _, alert := range alerts {
		if alert.Check == "proselint.Spelling" {
			found = append(found, alert)
		}
	}
	return found
}

// Spelling consistency compares the whole note, however it is split: variants
// several parts apart are reported at the later one, a part's own comparison
// is replaced rather than repeated, and cached parts change nothing.
func TestSpellingConsistencyComparesAcrossPartsWithWholeTextLines(t *testing.T) {
	_, rule := embeddedConsistencyRule(t)
	filler := func(n int) string {
		return fmt.Sprintf("Block %d is ordinary prose.\n%s\n\n", n, strings.Repeat("word ", analysisPartBytes/5))
	}
	reviewed := 0
	// The part reviewer stands in for Vale, which compares only within a part.
	review := func(_ context.Context, text string) ([]embedded.Alert, error) {
		reviewed++
		alerts := []embedded.Alert{{Check: "Test.Part", Match: text[:5], Line: 1, Span: []int{1, 5}}}
		return append(alerts, rule.alerts(text)...), nil
	}
	early := "😀 The colour of the cover, and its colour again.\n\n"
	late := "Ünïcode first, then the color.\nAnd the color once more.\n\n"
	text := early + filler(1) + filler(2) + filler(3) + late
	if parts := analysisParts(text, analysisPartBytes); len(parts) < 4 || strings.Contains(parts[0].text, "color.") {
		t.Fatalf("variants are not parts apart: %d parts", len(parts))
	}
	a := &grammarAnalyzer{review: review, consistency: rule}
	got, err := a.Analyze(context.Background(), text)
	if err != nil {
		t.Fatal(err)
	}
	lines := strings.Split(text, "\n")
	want := embedded.Alert{Check: "proselint.Spelling", Message: "Inconsistent spelling of 'color'.", Severity: "error", Match: "color", Line: len(lines) - 2, Span: []int{9, 13}}
	if spelling := spellingAlerts(got); len(spelling) != 1 || !reflect.DeepEqual(spelling[0], want) || lines[want.Line-1] != "And the color once more." {
		t.Fatalf("got %+v, want %+v", spelling, want)
	}
	// The finding takes its place in position order among the parts' alerts.
	for i := 1; i < len(got); i++ {
		if compareAlertPositions(got[i-1], got[i]) > 0 {
			t.Fatalf("out of order at %d: %+v", i, got)
		}
	}
	// Cached parts give the identical result, and so does a fresh analyzer.
	before := reviewed
	if again, err := a.Analyze(context.Background(), text); err != nil || reviewed != before || !reflect.DeepEqual(again, got) {
		t.Fatalf("cached scan differs: reviewed %d more, %v", reviewed-before, err)
	}
	if fresh, err := (&grammarAnalyzer{review: review, consistency: rule}).Analyze(context.Background(), text); err != nil || !reflect.DeepEqual(fresh, got) {
		t.Fatalf("fresh scan differs: %v", err)
	}
	// Editing away the early spelling rescans one part and clears the finding.
	edited := strings.ReplaceAll(early, "colour", "color") + filler(1) + filler(2) + filler(3) + late
	before = reviewed
	cleared, err := a.Analyze(context.Background(), edited)
	if err != nil || reviewed != before+1 || len(spellingAlerts(cleared)) != 0 {
		t.Fatalf("reviewed %d parts, %+v, %v", reviewed-before, spellingAlerts(cleared), err)
	}
	// A part that holds both spellings is reported once, at the note's last one.
	both := "The colour and the color.\n\n" + filler(1) + filler(2) + "A final color.\n"
	got, err = a.Analyze(context.Background(), both)
	if spelling := spellingAlerts(got); err != nil || len(spelling) != 1 || spelling[0].Line != strings.Count(both, "\n") || !reflect.DeepEqual(spelling[0].Span, []int{9, 13}) {
		t.Fatalf("got %+v, %v", spelling, err)
	}
}

// A note of about 60,000 words used to fail every scan: one regular
// expression walked the whole text and exceeded its 100 ms match budget.
func TestVeryLongNoteCompletesWithExactLateFindings(t *testing.T) {
	// The match budget is wall-clock time and the race detector slows regular
	// expression matching about fifteen times, so under it this would measure
	// the detector. The uninstrumented run of the same suite keeps the check.
	if raceDetector {
		t.Skip("wall-clock match budget; runs without the race detector")
	}
	rules, err := fs.Sub(bundled, "styles")
	if err != nil {
		t.Fatal(err)
	}
	a, err := newGrammarAnalyzer(rules)
	if err != nil {
		t.Fatal(err)
	}
	paragraph := "The team met on Tuesday to plan the next release of the editor.\nNobody expected the review to take the whole afternoon, yet it did.\n\n"
	var text strings.Builder
	// The first part holds both spellings; only the note's last one is reported.
	text.WriteString("The colour and the color differ.\n\n")
	for text.Len() < 360<<10 {
		text.WriteString(paragraph)
	}
	text.WriteString("She go home early.\nWe left in order to rest by the color wall.\n\n")
	source := text.String()
	alerts, err := a.Analyze(context.Background(), source)
	if err != nil {
		t.Fatal(err)
	}
	lines := strings.Split(source, "\n")
	found := map[string]bool{}
	for _, alert := range alerts {
		line := []rune(lines[alert.Line-1])
		if string(line[alert.Span[0]-1:alert.Span[1]]) != alert.Match {
			t.Fatalf("alert does not name its text: %+v in %q", alert, string(line))
		}
		if alert.Line >= len(lines)-4 {
			found[alert.Check+":"+alert.Match] = true
		}
	}
	if !found["FigaroGrammar.PronounVerbAgreement:go"] || !found["write-good.TooWordy:in order to"] || !found["proselint.Spelling:color"] {
		t.Fatalf("late findings are missing: %v", found)
	}
	if spelling := spellingAlerts(alerts); len(spelling) != 1 {
		t.Fatalf("spelling consistency reported %+v", spelling)
	}
}
