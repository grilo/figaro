package writing

import "strings"

// analysisPartBytes bounds the prose one native pass sees. A regular expression
// walks its whole input between matches, so its 100 ms match budget and the
// grammar token limit must apply to a bounded part, not to the note's length.
const analysisPartBytes = 64 << 10

type analysisPart struct {
	text string
	line int // line breaks before this part in the whole text
}

// analysisParts splits projected prose after blank lines, which no rule reads
// across, into parts of at most limit bytes. A block longer than the limit
// stays whole. Joining the parts gives back the text.
func analysisParts(text string, limit int) []analysisPart {
	parts := []analysisPart{}
	line := 0
	for len(text) > limit {
		cut := strings.LastIndex(text[:limit], "\n\n")
		if cut < 0 {
			if cut = strings.Index(text[limit-1:], "\n\n"); cut < 0 {
				break
			}
			cut += limit - 1
		}
		cut += 2
		parts = append(parts, analysisPart{text[:cut], line})
		line += strings.Count(text[:cut], "\n")
		text = text[cut:]
	}
	return append(parts, analysisPart{text, line})
}
