package grammar

import "testing"

// A masked span (U+FFFC) stands for a code span or link. The word after one is
// not the first word of its sentence, and words on either side are not adjacent.
func TestMaskedSpanIsNotASentenceStartOrAGap(t *testing.T) {
	lexicon := testLexicon(t)
	for _, c := range []struct {
		text string
		want []string
	}{
		{"She go home.", []string{"PronounVerbAgreement"}},
		{"See ￼. She go home.", []string{"PronounVerbAgreement"}},
		{"￼ she go home.", nil},
		{"First. ￼ she go home.", nil},
		{"Done.\n\n￼ lets go of the lock.", nil},
		{"￼ lets handle scrolling natively.", nil},
		{"Lets go home.", []string{"LetsConfusion"}},
		{"She ￼ go home.", nil},
		{"The ￼ method does not includes it.", []string{"DidPast"}},
		{"Depending of your application, call ￼ first.", []string{"DependOn"}},
	} {
		found, err := lexicon.Analyze(c.text)
		if err != nil {
			t.Fatal(err)
		}
		rules := []string{}
		for _, finding := range found {
			rules = append(rules, finding.Rule)
		}
		if len(rules) != len(c.want) {
			t.Errorf("%q: got %v, want %v", c.text, rules, c.want)
			continue
		}
		for i := range rules {
			if rules[i] != c.want[i] {
				t.Errorf("%q: got %v, want %v", c.text, rules, c.want)
			}
		}
	}
}
