package grammar

import (
	"os"
	"slices"
	"strings"
	"testing"

	"github.com/jdkato/prose/v3/tag"
)

func testLexicon(t *testing.T) Lexicon {
	t.Helper()
	b, err := os.ReadFile("../styles/config/dictionaries/harper.dict")
	if err != nil {
		t.Fatal(err)
	}
	return NewLexicon(string(b)).WithTagger(testTagger(t))
}

// The shipped tagger, as the native adapter wires it: a fake could not show
// how a real model labels a sentence that contains an error.
func testTagger(t *testing.T) Tagger {
	t.Helper()
	model, err := tag.New()
	if err != nil {
		t.Fatal(err)
	}
	return func(words []string) []string {
		labels := make([]string, len(words))
		for i, token := range model.Tag(words) {
			labels[i] = token.Tag
		}
		return labels
	}
}
func TestConservativeGrammarCorrections(t *testing.T) {
	lex := testLexicon(t)
	for _, c := range []struct{ source, rule, actual, replacement string }{
		{"He have a pen.", "PronounVerbAgreement", "have", "has"},
		{"She try every day.", "PronounVerbAgreement", "try", "tries"},
		{"It work well.", "PronounVerbAgreement", "work", "works"},
		{"She clean the house.", "PronounVerbAgreement", "clean", "cleans"},
		{"He own a car.", "PronounVerbAgreement", "own", "owns"},
		{"He like pizza.", "PronounVerbAgreement", "like", "likes"},
		{"She like to swim.", "PronounVerbAgreement", "like", "likes"},
		{"They works together.", "PronounVerbAgreement", "works", "work"},
		{"You has a pen.", "PronounVerbAgreement", "has", "have"},
		{"I does the work.", "PronounVerbAgreement", "does", "do"},
		{"I is here.", "IAmAgreement", "is", "am"},
		{"I are here.", "IAmAgreement", "are", "am"},
		{"She are here.", "PronounInflectionBe", "are", "is"},
		{"He am here.", "PronounInflectionBe", "am", "is"},
		{"We is here.", "PronounInflectionBe", "is", "are"},
		{"You am here.", "PronounInflectionBe", "am", "are"},
		{"They is here.", "PronounInflectionBe", "is", "are"},
		{"I want to went home.", "InflectedVerbAfterTo", "went", "go"},
		{"We need to tries again.", "InflectedVerbAfterTo", "tries", "try"},
		{"She is ready to working.", "InflectedVerbAfterTo", "working", "work"},
		{"I am willing to helped.", "InflectedVerbAfterTo", "helped", "help"},
		{"We could of gone home.", "ModalOf", "of", "have"},
		{"He should of written it.", "ModalOf", "of", "have"},
		{"They would of helped.", "ModalOf", "of", "have"},
		{"I want go home.", "MissingTo", "go", "to go"},
		{"They want be here.", "MissingTo", "be", "to be"},
		{"He wants do the work.", "MissingTo", "do", "to do"},
		{"We want learn more.", "MissingTo", "learn", "to learn"},
	} {
		t.Run(c.source, func(t *testing.T) {
			got, err := lex.Analyze(c.source)
			if err != nil {
				t.Fatal(err)
			}
			if len(got) != 1 || got[0].Rule != c.rule || got[0].Actual != c.actual || got[0].Replacement != c.replacement {
				t.Fatalf("unexpected findings: %+v", got)
			}
			f := got[0]
			runes := []rune(c.source)
			if string(runes[f.From:f.To]) != f.Actual {
				t.Fatal("inexact offsets")
			}
			corrected := string(runes[:f.From]) + f.Replacement + string(runes[f.To:])
			after, err := lex.Analyze(corrected)
			if err != nil || len(after) > 0 {
				t.Fatalf("correction is unstable: %q %+v %v", corrected, after, err)
			}
		})
	}
}
func TestValidAndAmbiguousGrammarIsLeftAlone(t *testing.T) {
	lex := testLexicon(t)
	for _, source := range []string{
		"She goes home.", "They work together.", "He has a pen.", "I have a pen.",
		"Does he go home?", "Did she go home?", "Can it work?", "Will they work?", "May he go home?",
		"I demand that he go home.", "We insist that she be here.", "He and she go home.", "John and I are here.",
		"He, she and I are here.", "I recommend that, in this case, he go home.",
		"She read a book yesterday.", "He put it there.", "It cost too much.", "She hit the ball.", "He cut the paper.",
		"They had worked together.", "If I were you, I would go.", "She was ready.", "I wish he were here.",
		"I want help.", "We need work.", "I want sleep.", "I want Go lessons.", "I need running shoes.",
		"I am used to working.", "We look forward to swimming.", "She is committed to helping.", "The key to growing plants is water.",
		"We should, of course, help.", "We could of course have helped.", "The might of Rome was great.", "The might of fallen empires is remembered.", "The must of aged wine is dark.", "All you need do is ask.", "I need go only once.", "The will of the people matters.",
		// A base form that is an adverb, comparative, preposition or bare adjective
		// after the pronoun is not a verb missing its “-s”.
		"It still works.", "He even tried twice.", "She better go now.", "He walked past the exam hall.", "It well may be true.",
		"He fast became a friend.", "It clear now.", "He like totally forgot.", "It like works.", "She near fainted.",
		"I want\n\ngo home.", "She ￼ go home.", "He. Go home.", "She\n\ngo home.", "I want, go home.",
	} {
		if got, err := lex.Analyze(source); err != nil || len(got) > 0 {
			t.Errorf("false positive on %q: %+v %v", source, got, err)
		}
	}
}
func TestGrammarUnicodeCRLFRepeatAndExplicitWorkLimit(t *testing.T) {
	lex := testLexicon(t)
	source := "😀 Café.\r\nShe go home.\n\nShe go home."
	got, err := lex.Analyze(source)
	if err != nil || len(got) != 2 {
		t.Fatalf("%+v %v", got, err)
	}
	for _, f := range got {
		if string([]rune(source)[f.From:f.To]) != "go" {
			t.Fatal("wrong Unicode range")
		}
	}
	if got[0].From >= got[1].From {
		t.Fatal("repeated matches lost their positions")
	}
	if _, err := lex.Analyze(strings.Repeat("word ", MaxTokens+1)); err != ErrWorkLimit {
		t.Fatal("missing bound", err)
	}
}

// Policy 9 cues never cross protected text or paragraph breaks, and the
// comma-joined existential keeps its correction when the comma ends a line.
func TestCommonErrorBoundaries(t *testing.T) {
	lex := testLexicon(t)
	for _, source := range []string{
		"We need to decide weather ￼ to keep it.", "We need to decide\n\nweather to keep it.",
		"Send it to Ana and\n\nI on Friday.", "Send it to Ana ￼ and I on Friday.",
		"Less\n\nqueries hit the database.", "Compare last years. Prices rose.",
		"I could care\n\nless.", "The migration is done.\n\nTheir is. A warning follows.",
		"The new design effects ￼ everyone.",
	} {
		if got, err := lex.Analyze(source); err != nil || len(got) > 0 {
			t.Errorf("boundary %q: %+v %v", source, got, err)
		}
	}
	got, err := lex.Analyze("The migration is almost done,\ntheir is one table left.")
	if err != nil || len(got) != 1 || got[0].Rule != "TheirToThere" || got[0].Replacement != "there" {
		t.Fatalf("comma-joined existential: %+v %v", got, err)
	}
}

// The tagger is a port. Without one the checks that need it abstain and no
// other check changes; with one, each token is labelled once.
func TestTaggedChecksNeedTheTagger(t *testing.T) {
	b, err := os.ReadFile("../styles/config/dictionaries/harper.dict")
	if err != nil {
		t.Fatal(err)
	}
	plain := NewLexicon(string(b))
	for _, source := range []string{"She very happy.", "Can you open window?", "My brother go to school every day.", "Yesterday my brother go to school."} {
		if got, err := plain.Analyze(source); err != nil || len(got) > 0 {
			t.Errorf("without a tagger %q: %+v %v", source, got, err)
		}
		if got, err := testLexicon(t).Analyze(source); err != nil || len(got) != 1 {
			t.Errorf("with a tagger %q: %+v %v", source, got, err)
		}
	}
	// A marker check does not depend on it.
	if got, err := plain.Analyze("Yesterday I go to the store."); err != nil || len(got) != 1 || got[0].Rule != "PastTimeTense" {
		t.Errorf("marker check: %+v %v", got, err)
	}
}

func TestTaggingPresentsTreebankSentences(t *testing.T) {
	var sentences [][]string
	fake := func(words []string) []string {
		sentences = append(sentences, append([]string{}, words...))
		labels := make([]string, len(words))
		for i, word := range words {
			labels[i] = "T:" + word
		}
		return labels
	}
	chars := []rune("I don’t know, she said. We're here ￼ now\n\nNext part")
	lex := Lexicon{tagger: fake}
	tokens := []token{}
	text, searched := string(chars), 0
	for _, f := range strings.Fields("I don’t know she said We're here now Next part") {
		at := searched + strings.Index(text[searched:], f)
		searched = at + len(f)
		from := len([]rune(text[:at]))
		tokens = append(tokens, token{word: strings.ToLower(f), actual: f, from: from, to: from + len([]rune(f))})
	}
	tagTokens(lex.tagger, chars, tokens)
	want := [][]string{{"I", "do", "n't", "know", ",", "she", "said", "."}, {"We", "'re", "here", "X", "now"}, {"Next", "part"}}
	if len(sentences) != len(want) {
		t.Fatalf("sentences: %q", sentences)
	}
	for i := range want {
		if strings.Join(sentences[i], " ") != strings.Join(want[i], " ") {
			t.Errorf("sentence %d: %q, want %q", i, sentences[i], want[i])
		}
	}
	// A contraction keeps the label of its first part; sentences are numbered.
	if tokens[1].pos != "T:do" || tokens[5].pos != "T:We" || tokens[0].sentence != 0 || tokens[5].sentence != 1 || tokens[8].sentence != 2 {
		t.Errorf("labels: %+v", tokens)
	}
}

// Corrections two checks agree on are reported once, and a dictionary plural
// that the port labels singular is read as plural.
func TestLearnerChecksDoNotRepeatOrMisreadPlurals(t *testing.T) {
	lex := testLexicon(t)
	got, err := lex.Analyze("I bought car last year.")
	if err != nil || len(got) != 1 || got[0].Replacement != "a car" {
		t.Errorf("repeat: %+v %v", got, err)
	}
	for _, source := range []string{"His definitions are clear.", "Their findings were published.", "The attachments are large."} {
		if got, err := lex.Analyze(source); err != nil || len(got) > 0 {
			t.Errorf("plural %q: %+v %v", source, got, err)
		}
	}
}

// An article correction offers “the” or “a/an” alone where the sentence
// decides it, and both, the more likely first, where it does not. Two checks
// that agree on the default are reported once with every alternative.
func TestArticleCorrectionsOfferEveryRightArticle(t *testing.T) {
	lex := testLexicon(t)
	for _, c := range []struct {
		source  string
		offered []string
	}{
		{"I bought car last year.", []string{"a car", "the car"}},
		{"Can you open window?", []string{"the window"}},
		{"There was dog in the yard.", []string{"a dog"}},
		{"She is teacher.", []string{"a teacher"}},
		{"We use same method.", []string{"the same"}},
	} {
		got, err := lex.Analyze(c.source)
		if err != nil || len(got) != 1 || got[0].Rule != "MissingArticle" {
			t.Errorf("%q: %+v %v", c.source, got, err)
			continue
		}
		if offered := append([]string{got[0].Replacement}, got[0].Alternatives...); !slices.Equal(offered, c.offered) {
			t.Errorf("%q: offered %q, want %q", c.source, offered, c.offered)
		}
	}
	merged := withoutRepeats([]Finding{
		{Rule: "MissingArticle", Replacement: "a car", From: 2, To: 5, Alternatives: []string{"the car"}},
		{Rule: "MissingArticle", Replacement: "a car", From: 2, To: 5, Alternatives: []string{"the car", "my car"}},
	})
	if len(merged) != 1 || !slices.Equal(merged[0].Alternatives, []string{"the car", "my car"}) {
		t.Errorf("merged: %+v", merged)
	}
}

func TestWordListLookupMatchesWholeWords(t *testing.T) {
	for _, c := range []struct {
		word, list string
		want       bool
	}{
		{"a", "an a", true}, {"an", "banana an", true}, {"ab", "abc ab", true}, {"ab", "abc xab", false},
		{"", "a b", false}, {"same", "the same", true}, {"sam", "the same", false}, {"the", "the", true}, {"long", "", false},
	} {
		if got := in(c.word, c.list); got != c.want {
			t.Errorf("in(%q, %q) = %v", c.word, c.list, got)
		}
	}
}
