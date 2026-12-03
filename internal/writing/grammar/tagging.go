package grammar

import "strings"

// tagTokens labels each token with the part of speech the tagger chooses for
// it in its sentence. The tagger was trained on Penn Treebank text, where
// punctuation and the parts of a contraction are separate words, so the
// sentence is presented in that shape and each token keeps the label of its
// first part (“don't” is tagged as “do”).
func tagTokens(tagger Tagger, chars []rune, tokens []token) {
	words, owners := []string{}, []int{}
	sentence := 0
	flush := func() {
		if len(words) == 0 {
			return
		}
		labels := tagger(words)
		for k, owner := range owners {
			if owner >= 0 && k < len(labels) && tokens[owner].pos == "" {
				tokens[owner].pos = labels[k]
			}
		}
		words, owners = words[:0], owners[:0]
		sentence++
	}
	for i := range tokens {
		tokens[i].sentence = sentence
		for _, part := range contractionParts(tokens[i].actual) {
			words = append(words, part)
			owners = append(owners, i)
		}
		end := len(chars)
		if i+1 < len(tokens) {
			end = tokens[i+1].from
		}
		gap := chars[tokens[i].to:end]
		closed := false
		for k, c := range gap {
			switch {
			case c == ',' || c == ';' || c == ':':
				words, owners = append(words, string(c)), append(owners, -1)
			case c == '￼':
				// A masked code span or link usually stands where a name would.
				words, owners = append(words, "X"), append(owners, -1)
			case c == '.' || c == '!' || c == '?':
				words, owners = append(words, string(c)), append(owners, -1)
				closed = true
			case c == '\n' && k+1 < len(gap) && gap[k+1] == '\n':
				closed = true
			}
			if closed {
				break
			}
		}
		if closed || i+1 == len(tokens) || len(words) > 400 {
			flush()
		}
	}
}

func contractionParts(actual string) []string {
	w := strings.ReplaceAll(actual, "’", "'")
	lower := strings.ToLower(w)
	if stem, ok := strings.CutSuffix(lower, "n't"); ok && stem != "" {
		return []string{w[:len(stem)], "n't"}
	}
	for _, suffix := range []string{"'m", "'re", "'ve", "'ll", "'d", "'s"} {
		if stem, ok := strings.CutSuffix(lower, suffix); ok && stem != "" {
			return []string{w[:len(stem)], suffix}
		}
	}
	return []string{w}
}

func (s *grammarScan) pos(i int) string {
	if i < 0 || i >= len(s.tokens) {
		return ""
	}
	return s.tokens[i].pos
}

func finiteTag(pos string) bool { return in(pos, "VB VBP VBZ VBD MD") }
func verbTag(pos string) bool   { return strings.HasPrefix(pos, "VB") }

// verbless is true when no word in the sentence of token i could be its verb,
// by the tagger's choice or by the dictionary's verb forms. skip is the token
// under review: a tagger that finds no verb often promotes the predicate to
// one (“We ready” is labelled as a verb), so its label there proves nothing.
func (s *grammarScan) verbless(i, skip int) bool {
	first := i
	for first > 0 && s.tokens[first-1].sentence == s.tokens[i].sentence {
		first--
	}
	for k := first; k < len(s.tokens) && s.tokens[k].sentence == s.tokens[i].sentence; k++ {
		t := s.tokens[k]
		if k == skip {
			continue
		}
		if finiteTag(t.pos) || be(t.word) || modal(t.word) || in(t.word, "do does did have has had") || strings.Contains(t.word, "'") {
			return false
		}
		if s.lex.words[t.word]&(third|past) != 0 && s.lex.words[t.word]&(noun|adjective) == 0 {
			return false
		}
	}
	return true
}
