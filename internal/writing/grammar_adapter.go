package writing

import (
	"context"
	"crypto/sha256"
	"io/fs"

	"figaro/internal/writing/grammar"
	"github.com/jdkato/prose/v3/tag"
	"github.com/vale-cli/vale/v3/embedded"
)

// partOfSpeechTagger adapts the perceptron tagger that the embedded Vale
// engine already loads; both share one copy of its model. The pure grammar
// package sees only the function.
func partOfSpeechTagger() (grammar.Tagger, error) {
	model, err := tag.New()
	if err != nil {
		return nil, err
	}
	return func(words []string) []string {
		tokens := model.Tag(words)
		labels := make([]string, len(tokens))
		for i, token := range tokens {
			labels[i] = token.Tag
		}
		return labels
	}, nil
}

type grammarAnalyzer struct {
	vale    *embedded.Engine
	lexicon grammar.Lexicon
	// review checks one part; its result depends on that part's text alone.
	review func(context.Context, string) ([]embedded.Alert, error)
	// The previous scan's parts. Only the worker goroutine reads or replaces it.
	parts map[[sha256.Size]byte][]embedded.Alert
	// consistency compares spellings across the whole text, which a part
	// cannot; its per-part alerts are replaced by the note-wide ones.
	consistency consistencyRule
}

func newGrammarAnalyzer(rules fs.FS) (*grammarAnalyzer, error) {
	dictionary, err := fs.ReadFile(rules, "config/dictionaries/harper.dict")
	if err != nil {
		return nil, err
	}
	vale, err := embedded.New(rules)
	if err != nil {
		return nil, err
	}
	tagger, err := partOfSpeechTagger()
	if err != nil {
		return nil, err
	}
	source, err := fs.ReadFile(rules, spellingConsistencyRule)
	if err != nil {
		return nil, err
	}
	consistency, err := parseConsistencyRule(spellingConsistencyRule, source)
	if err != nil {
		return nil, err
	}
	analyzer := &grammarAnalyzer{vale: vale, lexicon: grammar.NewLexicon(string(dictionary)).WithTagger(tagger), consistency: consistency}
	analyzer.review = analyzer.analyzePart
	return analyzer, nil
}

// Analyze reviews the text in bounded parts and reuses the parts the previous
// scan already reviewed, so editing a long note rescans only the part that
// changed. A part's result depends on nothing outside it. Spelling consistency
// (proselint.Spelling) compares the whole text in one linear pass instead, so
// both spellings are compared wherever the parts are cut; acronym definitions
// are compared note-wide by the frontend's resolver.
func (a *grammarAnalyzer) Analyze(ctx context.Context, text string) ([]embedded.Alert, error) {
	alerts := []embedded.Alert{}
	reviewed := map[[sha256.Size]byte][]embedded.Alert{}
	for _, part := range analysisParts(text, analysisPartBytes) {
		if err := ctx.Err(); err != nil {
			return nil, err
		}
		key := sha256.Sum256([]byte(part.text))
		found, known := a.parts[key]
		if !known {
			var err error
			if found, err = a.review(ctx, part.text); err != nil {
				return nil, err
			}
		}
		reviewed[key] = found
		for _, alert := range found {
			if a.consistency.owns(alert) {
				continue
			}
			alert.Line += part.line
			alerts = append(alerts, alert)
		}
		// Never return a partial collection after an intermediate bound is reached.
		if len(alerts) > 32768 {
			return nil, grammar.ErrWorkLimit
		}
	}
	if err := ctx.Err(); err != nil {
		return nil, err
	}
	alerts = withConsistencyAlerts(alerts, a.consistency.alerts(text))
	a.parts = reviewed
	return mergeGrammarAlerts(alerts), nil
}

func (a *grammarAnalyzer) analyzePart(ctx context.Context, text string) ([]embedded.Alert, error) {
	alerts, err := a.vale.Analyze(ctx, text)
	if err != nil {
		return nil, err
	}
	// The pure pass is bounded; the coordinator owns cancellation and deadlines.
	if err := ctx.Err(); err != nil {
		return nil, err
	}
	findings, err := a.lexicon.Analyze(text)
	if err != nil {
		return nil, err
	}
	if err := ctx.Err(); err != nil {
		return nil, err
	}
	// Convert rune offsets in one pass, preserving repeated matches and Unicode.
	line, column, pos := 1, 1, 0
	chars := []rune(text)
	for _, finding := range findings {
		// Rules at the same token are possible, so locate from the containing line.
		if finding.From < pos {
			line, column, pos = 1, 1, 0
		}
		for pos < finding.From {
			if chars[pos] == '\n' {
				line++
				column = 1
			} else {
				column++
			}
			pos++
		}
		alert := embedded.Alert{Check: "FigaroGrammar." + finding.Rule, Message: finding.Message, Severity: "warning", Match: finding.Actual, Line: line, Span: []int{column, column + finding.To - finding.From - 1}}
		// The default correction comes first; the frontend offers each in order.
		if finding.Replacement != "" {
			alert.Action.Name = "replace"
			alert.Action.Params = append([]string{finding.Replacement}, finding.Alternatives...)
		}
		alerts = append(alerts, alert)
	}
	return alerts, nil
}
