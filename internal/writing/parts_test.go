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
	for text.Len() < 360<<10 {
		text.WriteString(paragraph)
	}
	text.WriteString("She go home early.\nWe left in order to rest.\n\n")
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
	if !found["FigaroGrammar.PronounVerbAgreement:go"] || !found["write-good.TooWordy:in order to"] {
		t.Fatalf("late findings are missing: %v", found)
	}
}
