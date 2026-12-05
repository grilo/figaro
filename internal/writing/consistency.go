package writing

import (
	"bytes"
	"fmt"
	"maps"
	"path"
	"slices"
	"strings"
	"unicode"
	"unicode/utf8"

	"github.com/vale-cli/vale/v3/embedded"
	"gopkg.in/yaml.v3"
)

// spellingConsistencyRule is the one embedded Vale rule that compares a note
// as a whole. The adapter reviews a long note in parts, so the analyzer runs
// this rule itself over the whole text instead.
const spellingConsistencyRule = "proselint/Spelling.yml"

// consistencyRule is a Vale `consistency` rule whose pairs are plain words.
// Vale matches each pair with `(?i)\b(?:(one)|(other))\b`; for plain words
// that is a whole run of word characters, so the comparison needs no regular
// expression and costs one pass over the text.
type consistencyRule struct {
	check, message, severity string
	ignoreCase               bool
	// words maps each spelling to its pair; variant is 0 or 1 within it.
	words             map[string]consistencyWord
	pairs             int
	shortest, longest int
}

type consistencyWord struct{ pair, variant int }

// parseConsistencyRule reads a rule file as Vale does. It refuses any option
// this comparison does not reproduce, so a changed rule fails at startup
// rather than drifting from Vale.
func parseConsistencyRule(file string, source []byte) (consistencyRule, error) {
	var definition struct {
		Extends    string            `yaml:"extends"`
		Message    string            `yaml:"message"`
		Level      string            `yaml:"level"`
		Ignorecase bool              `yaml:"ignorecase"`
		Either     map[string]string `yaml:"either"`
	}
	decoder := yaml.NewDecoder(bytes.NewReader(source))
	decoder.KnownFields(true)
	if err := decoder.Decode(&definition); err != nil {
		return consistencyRule{}, fmt.Errorf("%s: %w", file, err)
	}
	switch {
	case definition.Extends != "consistency":
		return consistencyRule{}, fmt.Errorf("%s: not a consistency rule", file)
	case definition.Message == "" || len(definition.Either) == 0:
		return consistencyRule{}, fmt.Errorf("%s: missing message or pairs", file)
	case !slices.Contains([]string{"suggestion", "warning", "error"}, definition.Level):
		return consistencyRule{}, fmt.Errorf("%s: unknown level %q", file, definition.Level)
	}
	rule := consistencyRule{
		check:      strings.TrimSuffix(path.Dir(file)+"."+path.Base(file), path.Ext(file)),
		message:    definition.Message,
		severity:   definition.Level,
		ignoreCase: definition.Ignorecase,
		words:      map[string]consistencyWord{},
	}
	// Vale walks the map in no fixed order; each pair is independent, so the
	// order only names them.
	for _, one := range slices.Sorted(maps.Keys(definition.Either)) {
		for variant, word := range []string{one, definition.Either[one]} {
			if word == "" || strings.TrimFunc(word, isASCIILetter) != "" {
				return consistencyRule{}, fmt.Errorf("%s: %q is not a plain word", file, word)
			}
			if rule.ignoreCase {
				word = strings.ToLower(word)
			}
			if _, taken := rule.words[word]; taken {
				return consistencyRule{}, fmt.Errorf("%s: %q appears twice", file, word)
			}
			rule.words[word] = consistencyWord{rule.pairs, variant}
			rule.longest = max(rule.longest, len(word))
			if rule.shortest == 0 || len(word) < rule.shortest {
				rule.shortest = len(word)
			}
		}
		rule.pairs++
	}
	return rule, nil
}

func isASCIILetter(r rune) bool { return 'a' <= r && r <= 'z' || 'A' <= r && r <= 'Z' }

// isValeWordChar is `\w` to Vale's regular-expression engine, which decides
// where its `\b` falls: letters, nonspacing marks, decimal digits, connector
// punctuation and the zero-width joiners.
func isValeWordChar(r rune) bool {
	if r < utf8.RuneSelf {
		return r == '_' || '0' <= r && r <= '9' || isASCIILetter(r)
	}
	return unicode.In(r, unicode.L, unicode.Mn, unicode.Nd, unicode.Pc) || r == '\u200C' || r == '\u200D'
}

// foldToASCII is the lower-case ASCII letter a pattern letter matches ch as,
// under the engine's case-insensitive comparison, or ch itself. The engine
// compares by simple case folding: long s (ſ) matches s and the Kelvin sign
// matches k, but dotted capital I (İ) matches no ASCII letter.
func foldToASCII(ch rune) rune {
	if 'A' <= ch && ch <= 'Z' {
		return ch + 'a' - 'A'
	}
	if ch < utf8.RuneSelf {
		return ch
	}
	for other := unicode.SimpleFold(ch); other != ch; other = unicode.SimpleFold(other) {
		if other < utf8.RuneSelf {
			return foldToASCII(other)
		}
	}
	return ch
}

// owns reports whether an alert came from this rule's per-part run.
func (r consistencyRule) owns(alert embedded.Alert) bool {
	return r.check != "" && alert.Check == r.check
}

// alerts reports, for each pair whose two spellings both occur in text, the
// last occurrence of either, as Vale's consistency check does for one block.
// Lines and 1-based inclusive rune columns are counted from text's start.
func (r consistencyRule) alerts(text string) []embedded.Alert {
	if r.pairs == 0 {
		return nil
	}
	seen := make([][2]bool, r.pairs)
	last := make([]int, r.pairs) // byte offset of the latest occurrence
	folded := make([]byte, 0, r.longest)
	for i := 0; i < len(text); {
		start := i
		ch, size := rune(text[i]), 1
		if ch >= utf8.RuneSelf {
			ch, size = utf8.DecodeRuneInString(text[i:])
		}
		if !isValeWordChar(ch) {
			i += size
			continue
		}
		// One run of word characters, folded as the engine compares it.
		folded = folded[:0]
		plain := true
		for i < len(text) {
			if ch, size = rune(text[i]), 1; ch >= utf8.RuneSelf {
				ch, size = utf8.DecodeRuneInString(text[i:])
			}
			if !isValeWordChar(ch) {
				break
			}
			i += size
			if r.ignoreCase {
				ch = foldToASCII(ch)
			}
			if plain = plain && ch < utf8.RuneSelf && len(folded) < r.longest; plain {
				folded = append(folded, byte(ch))
			}
		}
		if !plain || len(folded) < r.shortest {
			continue
		}
		if word, found := r.words[string(folded)]; found {
			seen[word.pair][word.variant] = true
			last[word.pair] = start
		}
	}
	alerts := []embedded.Alert{}
	for pair, both := range seen {
		if !both[0] || !both[1] {
			continue
		}
		start := last[pair]
		end := start
		for end < len(text) {
			ch, size := utf8.DecodeRuneInString(text[end:])
			if !isValeWordChar(ch) {
				break
			}
			end += size
		}
		lineStart := strings.LastIndexByte(text[:start], '\n') + 1
		column := utf8.RuneCountInString(text[lineStart:start]) + 1
		match := text[start:end]
		alerts = append(alerts, embedded.Alert{
			Check:    r.check,
			Message:  strings.ReplaceAll(fmt.Sprintf(r.message+"%[2]s", match, ""), "\n", " "),
			Severity: r.severity,
			Match:    match,
			Line:     strings.Count(text[:start], "\n") + 1,
			Span:     []int{column, column + utf8.RuneCountInString(match) - 1},
		})
	}
	slices.SortFunc(alerts, compareAlertPositions)
	return alerts
}

func compareAlertPositions(a, b embedded.Alert) int {
	if a.Line != b.Line {
		return a.Line - b.Line
	}
	return a.Span[0] - b.Span[0]
}

// withConsistencyAlerts places each note-wide alert before the first alert
// that Vale's position order puts after it, keeping the rest in their order.
func withConsistencyAlerts(alerts, noteWide []embedded.Alert) []embedded.Alert {
	for _, alert := range noteWide {
		at := slices.IndexFunc(alerts, func(other embedded.Alert) bool {
			return len(other.Span) == 2 && compareAlertPositions(other, alert) > 0
		})
		if at < 0 {
			at = len(alerts)
		}
		alerts = slices.Insert(alerts, at, alert)
	}
	return alerts
}
