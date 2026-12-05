package grammar

import "strings"

// Policy 12 adds errors that writers carry over from other languages: tense
// choice, articles and word order. None of them can be decided from one word,
// so each check needs a marker that leaves a single reading (a finished time,
// “since” with a starting point, a question mark) and abstains without it.
func (s *grammarScan) learnerErrors(i int) {
	s.pastTimeTense(i)
	s.perfectWithPastTime(i)
	s.sincePresentTense(i)
	s.futureInTimeClause(i)
	s.conditionalWould(i)
	s.stativeProgressive(i)
	s.beBaseVerb(i)
	s.learnerVerbPatterns(i)
	s.missingArticle(i)
	s.articleWithMassNoun(i)
	s.unneededArticle(i)
	s.embeddedQuestionOrder(i)
	s.adverbBeforeObject(i)
	s.adverbPlacement(i)
	s.questionWordOrder(i)
	s.learnerWordOrder(i)
	s.taggedErrors(i)
}

// irregularForms lists the simple past and the past participle. Verbs whose
// past equals their base form are in invariantVerbs: their tense is not visible.
var irregularForms = map[string][2]string{
	"go": {"went", "gone"}, "do": {"did", "done"}, "have": {"had", "had"}, "see": {"saw", "seen"}, "eat": {"ate", "eaten"},
	"write": {"wrote", "written"}, "run": {"ran", "run"}, "take": {"took", "taken"}, "make": {"made", "made"}, "give": {"gave", "given"},
	"speak": {"spoke", "spoken"}, "buy": {"bought", "bought"}, "bring": {"brought", "brought"}, "think": {"thought", "thought"},
	"catch": {"caught", "caught"}, "teach": {"taught", "taught"}, "fight": {"fought", "fought"}, "hear": {"heard", "heard"},
	"say": {"said", "said"}, "tell": {"told", "told"}, "know": {"knew", "known"}, "understand": {"understood", "understood"},
	"find": {"found", "found"}, "lose": {"lost", "lost"}, "leave": {"left", "left"}, "feel": {"felt", "felt"}, "keep": {"kept", "kept"},
	"sleep": {"slept", "slept"}, "become": {"became", "become"}, "begin": {"began", "begun"}, "come": {"came", "come"},
	"choose": {"chose", "chosen"}, "drive": {"drove", "driven"}, "break": {"broke", "broken"}, "fall": {"fell", "fallen"},
	"forget": {"forgot", "forgotten"}, "grow": {"grew", "grown"}, "fly": {"flew", "flown"}, "drink": {"drank", "drunk"},
	"sing": {"sang", "sung"}, "swim": {"swam", "swum"}, "send": {"sent", "sent"}, "spend": {"spent", "spent"},
	"build": {"built", "built"}, "win": {"won", "won"}, "wear": {"wore", "worn"}, "meet": {"met", "met"}, "pay": {"paid", "paid"},
	"sell": {"sold", "sold"}, "hold": {"held", "held"}, "stand": {"stood", "stood"}, "sit": {"sat", "sat"}, "get": {"got", "got"},
	"lead": {"led", "led"}, "mean": {"meant", "meant"}, "show": {"showed", "shown"}, "ride": {"rode", "ridden"},
	"rise": {"rose", "risen"}, "wake": {"woke", "woken"}, "draw": {"drew", "drawn"}, "throw": {"threw", "thrown"},
	"steal": {"stole", "stolen"}, "lend": {"lent", "lent"}, "deal": {"dealt", "dealt"}, "feed": {"fed", "fed"},
	"hide": {"hid", "hidden"}, "shake": {"shook", "shaken"}, "stick": {"stuck", "stuck"}, "tear": {"tore", "torn"},
	"bite": {"bit", "bitten"}, "blow": {"blew", "blown"}, "freeze": {"froze", "frozen"}, "ring": {"rang", "rung"},
	"withdraw": {"withdrew", "withdrawn"}, "ship": {"shipped", "shipped"},
}

const invariantVerbs = "read cut put hit let set shut cost hurt quit split spread cast beat bid bet fit burst upset broadcast input output"

func consonant(c byte) bool { return c >= 'a' && c <= 'z' && !strings.ContainsRune("aeiou", rune(c)) }

// regularPast applies the spelling rules and returns only a form the pinned
// dictionary knows, so an unknown verb is never given an invented past.
func (l Lexicon) regularPast(verb string) string {
	n := len(verb)
	if n < 2 || l.words[verb]&base == 0 {
		return ""
	}
	candidate := verb + "ed"
	switch {
	case verb[n-1] == 'e':
		candidate = verb + "d"
	case verb[n-1] == 'y' && consonant(verb[n-2]):
		candidate = verb[:n-1] + "ied"
	case n >= 3 && consonant(verb[n-1]) && !strings.ContainsRune("wxy", rune(verb[n-1])) && !consonant(verb[n-2]) && consonant(verb[n-3]):
		doubled := verb + verb[n-1:] + "ed"
		syllables := 0
		for k := 0; k < n; k++ {
			if !consonant(verb[k]) && (k == 0 || consonant(verb[k-1])) {
				syllables++
			}
		}
		// One-syllable verbs double (“planned”); longer ones double only when
		// the plain form does not exist (“preferred”, but “traveled”).
		if _, known := l.words[doubled]; known && (syllables == 1 || !l.known(candidate)) {
			candidate = doubled
		}
	}
	if !l.known(candidate) {
		return ""
	}
	return candidate
}

func (l Lexicon) known(word string) bool { _, ok := l.words[word]; return ok }

func (l Lexicon) pastForm(verb string) string {
	if forms, ok := irregularForms[verb]; ok {
		return forms[0]
	}
	if in(verb, invariantVerbs) {
		return ""
	}
	return l.regularPast(verb)
}

func (l Lexicon) participleForm(verb string) string {
	if forms, ok := irregularForms[verb]; ok {
		return forms[1]
	}
	if in(verb, invariantVerbs) {
		return verb
	}
	return l.regularPast(verb)
}

const weekdays = "monday tuesday wednesday thursday friday saturday sunday"
const monthNames = "january february march april june july august september october november december"
const timeUnits = "second seconds minute minutes hour hours day days week weeks month months year years decade decades"
const countWords = "a an one two three four five six seven eight nine ten eleven twelve fifteen twenty thirty forty fifty several few many"

// pastMarker returns the length in tokens of a finished-time expression that
// starts at j: “yesterday”, “last week”, “two days ago”.
func (s *grammarScan) pastMarker(j int) int {
	w := s.at(j, 0).word
	switch {
	case w == "yesterday":
		if in(s.at(j, 1).word, "morning afternoon evening") {
			return 2
		}
		return 1
	case w == "last" && in(s.at(j, 1).word, "night week month year weekend summer winter spring autumn "+weekdays):
		return 2
	case numeric(w) || in(w, countWords):
		k := 1
		if w == "a" && s.at(j, 1).word == "few" {
			k = 2
		}
		if in(s.at(j, k).word, timeUnits) && s.at(j, k+1).word == "ago" {
			return k + 2
		}
	}
	return 0
}

// timePoint returns the length of a starting point after “since”.
func (s *grammarScan) timePoint(j int) int {
	w := s.at(j, 0).word
	switch {
	case len(w) == 4 && numeric(w) && in(w[:2], "19 20"):
		return 1
	case in(w, "yesterday childhood birth then "+weekdays):
		return 1
	case in(w, monthNames):
		if next := s.at(j, 1).word; numeric(next) && len(next) <= 4 {
			return 2
		}
		return 1
	case w == "last" && in(s.at(j, 1).word, "night week month year weekend summer winter spring autumn "+weekdays):
		return 2
	}
	return 0
}

func (s *grammarScan) clauseLast(i int) int {
	for i+1 < len(s.tokens) && s.tokens[i+1].clause == s.tokens[i].clause {
		i++
	}
	return i
}

// closing is the first character after the clause that contains token i.
func (s *grammarScan) closing(i int) rune {
	for _, c := range s.chars[s.tokens[s.clauseLast(i)].to:] {
		if c != ' ' && c != '\t' {
			return c
		}
	}
	return 0
}

func (s *grammarScan) ends(i int) bool { return s.terminal(i) || s.followedByComma(i) }

// plainStretch is true when no token in [from, to) could start another clause
// or be its verb. A time marker after such a stretch belongs to the main verb.
func (s *grammarScan) plainStretch(from, to int) bool {
	for k := from; k < to; k++ {
		w := s.tokens[k].word
		if s.finite(k) || in(w, "i you he she we they that which who whom whose what where when why how if because whether since than") {
			return false
		}
	}
	return true
}

// afterVerb is where the rest of the clause starts: a form of “be” takes its
// predicate with it (“am very tired”, “are married”), which is not a new verb.
func (s *grammarScan) afterVerb(v int) int {
	k := v + 1
	if !be(s.tokens[v].word) {
		return k
	}
	for n := 0; n < 2 && in(s.at(v, k-v).word, "very really so quite too not still"); n++ {
		k++
	}
	if w := s.at(v, k-v).word; w != "" && s.lex.isParticiple(w) && !be(w) {
		k++
	}
	return k
}

// endMarker finds a time expression that closes the clause after token v.
func (s *grammarScan) endMarker(v int, marker func(int) int) int {
	for m := v + 1; m < len(s.tokens) && s.tokens[m].clause == s.tokens[v].clause; m++ {
		if n := marker(m); n > 0 && s.ends(m+n-1) {
			return m
		}
	}
	return -1
}

const markerPrepositions = "from than like as since by about until till before after of for over with on at in to the this that past these those"

// A clause that opens with a finished time: “Yesterday I”, “Last week, she”.
func (s *grammarScan) afterPastMarker(i int) bool {
	for n := 1; n <= 4 && i-n >= 0; n++ {
		m := i - n
		if !s.initial(m) || s.pastMarker(m) != n {
			continue
		}
		if s.tokens[m].clause == s.tokens[i].clause || s.afterComma(i) && s.tokens[m].clause == s.tokens[i-1].clause {
			return true
		}
	}
	return false
}

const commentVerbs = "think believe guess suppose know hope remember mean assume bet swear doubt understand recall gather hear thinks believes knows hopes remembers means"
const stativeVerbs = commentVerbs + " want need plan like love hate prefer miss wish expect feel regret forget enjoy dislike mind care wants needs plans likes loves hates prefers misses wishes expects feels regrets forgets enjoys minds cares"

// presentAsPast returns the simple past of a present-tense verb at v.
func (s *grammarScan) presentAsPast(v int) string {
	w := s.at(v, 0).word
	if w == "" || !s.lower(v) {
		return ""
	}
	labels := s.lex.words[w]
	switch {
	case in(w, "am is"):
		return "was"
	case w == "are":
		return "were"
	case in(w, "don't doesn't"):
		return "didn't"
	case in(w, "have has"):
		if next := s.at(v, 1).word; next == "been" || s.lex.isParticiple(next) || in(next, "already just never not") {
			return ""
		}
		return "had"
	case modal(w) || in(w, "do does did had was were") || irregularLemmas[w] != "" || in(w, "lay rose bore bound wound ground"):
		return "" // already a past form, even where it is also a base verb (“saw”, “found”)
	case labels&third != 0 && labels&base == 0:
		return s.lex.pastForm(s.lex.lemma(w))
	case labels&base != 0 && labels&past == 0:
		return s.lex.pastForm(w)
	}
	return ""
}

// “Yesterday I go to the store.” “We meet the client last week.”
func (s *grammarScan) pastTimeTense(i int) {
	t := s.tokens[i]
	if !pronoun(t.word) || in(s.at(i, 1).word, commentVerbs) {
		return
	}
	v := i + 1
	replacement := s.presentAsPast(v)
	if replacement == "" {
		return
	}
	front := s.afterPastMarker(i)
	if !front {
		if !s.initial(i) || in(s.tokens[v].word, stativeVerbs) {
			return
		}
		m := s.endMarker(v, s.pastMarker)
		// A distant time belongs to a nearer noun: “I am writing with
		// reference to my stay in your hotel last week.”
		if m < 0 || m-v > 8 || !s.plainStretch(min(s.afterVerb(v), m), m) || m > v+1 && in(s.at(m, -1).word, markerPrepositions) {
			return
		}
	}
	s.emit("PastTimeTense", "Use the past tense with a finished time such as “yesterday” or “last week”.", v, v, replacement)
}

// “I have seen him yesterday.” The present perfect cannot say when.
func (s *grammarScan) perfectWithPastTime(i int) {
	t, subject, contracted := s.tokens[i], "", false
	switch {
	case in(t.word, "have has") && pronoun(s.at(i, -1).word):
		// “Should I have called yesterday?” is a modal perfect.
		if before := s.at(i, -2).word; modal(before) || in(before, "do does did") {
			return
		}
		subject = s.at(i, -1).word
	case in(t.word, "i've we've you've they've"):
		subject, contracted = t.word[:len(t.word)-3], true
	default:
		return
	}
	p, adverbs := i+1, ""
	for n := 0; n < 2 && in(s.at(i, p-i).word, "already just also really actually"); n++ {
		adverbs += s.tokens[p].actual + " "
		p++
	}
	word := s.at(i, p-i).word
	if word == "" || !s.lower(p) {
		return
	}
	replacement := ""
	switch {
	case word == "been":
		replacement = "were"
		if in(subject, "i he she it") {
			replacement = "was"
		}
	case s.lex.isParticiple(word) || irregularLemmas[word] != "" || in(word, "come become run "+invariantVerbs):
		verb := s.lex.lemma(word)
		if verb == "" && s.lex.words[word]&base != 0 {
			verb = word
		}
		if replacement = s.lex.pastForm(verb); replacement == "" && in(verb, invariantVerbs) {
			replacement = verb
		}
	}
	if replacement == "" {
		return
	}
	m := s.endMarker(p, s.pastMarker)
	if m < 0 || !s.plainStretch(p+1, m) || m > p+1 && in(s.at(m, -1).word, markerPrepositions) {
		return
	}
	replacement = adverbs + replacement
	if contracted {
		// The contraction holds the subject: “I've seen” becomes “I saw”.
		actual := s.tokens[i].actual
		replacement = actual[:strings.IndexAny(actual, "'’")] + " " + replacement
	}
	s.emit("PerfectWithPastTime", "Use the simple past with a finished time such as “yesterday”; “have” with a past participle cannot say when.", i, p, replacement)
}

// “I live here since 2010.” “She is sick since Monday.” “I know him for ten
// years now.” A state that began in the past and continues takes “have”.
func (s *grammarScan) sincePresentTense(i int) {
	t := s.tokens[i]
	if !pronoun(t.word) || !s.subjectPosition(i) {
		return
	}
	v := i + 1
	w := s.at(i, 1).word
	if w == "" || !s.lower(v) {
		return
	}
	have := "have"
	if in(t.word, "he she it") {
		have = "has"
	}
	labels, replacement := s.lex.words[w], ""
	switch {
	case in(w, "am is are"):
		replacement = have + " been"
	case in(w, "have has"):
		if next := s.at(v, 1).word; next == "been" || s.lex.isParticiple(next) || in(next, "to already just never not") {
			return
		}
		replacement = have + " had"
	case modal(w) || in(w, "do does did had was were") || t.word == "it":
		return
	case labels&third != 0 && labels&base == 0 && have == "has":
		if form := s.lex.participleForm(s.lex.lemma(w)); form != "" {
			replacement = "has " + form
		}
	case labels&base != 0 && labels&past == 0:
		if form := s.lex.participleForm(w); form != "" {
			replacement = have + " " + form
		}
	}
	if replacement == "" {
		return
	}
	found := false
	for k := v + 1; k < len(s.tokens) && s.tokens[k].clause == s.tokens[v].clause && !found; k++ {
		switch s.tokens[k].word {
		case "since":
			n := s.timePoint(k + 1)
			found = n > 0 && (s.ends(k+n) || in(s.at(k, n+1).word, "and but so")) && s.plainStretch(min(s.afterVerb(v), k), k)
		case "for":
			unit := k + 2
			if s.at(k, 1).word == "a" && s.at(k, 2).word == "few" {
				unit++
			}
			amount := s.at(k, 1).word
			found = (numeric(amount) || in(amount, countWords)) && in(s.at(k, unit-k).word, timeUnits) &&
				s.at(k, unit-k+1).word == "now" && s.ends(unit+1) && s.plainStretch(min(s.afterVerb(v), k), k)
		}
	}
	// “It is a long time since Monday” measures the gap and keeps “is”.
	if !found || t.word == "it" && !in(s.at(v, 1).word, "broken closed open down offline sick here there like") {
		return
	}
	s.emit("SincePresentTense", "Use “have” or “has” with a past participle for something that began in the past and still continues.", v, v, replacement)
}

func (s *grammarScan) earlierWord(i int, list string) bool {
	for k := i - 1; k >= 0 && s.tokens[k].clause == s.tokens[i].clause; k-- {
		if in(s.tokens[k].word, list) {
			return true
		}
	}
	return false
}

// “When I will arrive, I will call you.” A time or condition clause about the
// future takes the present tense.
func (s *grammarScan) futureInTimeClause(i int) {
	t := s.tokens[i]
	conjunction := t.word
	if t.word == "as" && s.at(i, -1).word == "soon" && s.at(i, -2).word == "as" {
		conjunction = "as soon as"
	}
	subject, first, v := s.at(i, 1).word, i+2, i+3
	switch {
	case pronoun(subject) && s.at(i, 2).word == "will":
	case in(subject, "i'll you'll he'll she'll it'll we'll they'll"):
		subject, first, v = subject[:len(subject)-3], i+1, i+2
	default:
		return
	}
	closed := s.closing(i) == ','
	switch conjunction {
	case "until", "till", "as soon as":
	case "after", "once":
		// Mid-sentence these are often a preposition or an adverb with the
		// pronoun as its object (“everything after it will be removed”).
		if !s.initial(i) || !closed {
			return
		}
	case "when":
		// “I don't know when he will arrive” is an indirect question.
		opening := s.initial(i) && closed
		later := s.earlierWord(i, "will i'll we'll you'll he'll she'll they'll") &&
			!s.earlierWord(i, "know knows tell tells ask asks wonder sure idea decide decides say says see check confirm announce guess predict matter matters")
		if !opening && !later {
			return
		}
	case "if":
		if !s.initial(i) || !closed || !in(subject, "i we he she they") {
			return
		}
	default:
		return
	}
	verb := s.at(i, v-i).word
	if verb == "" || !s.lower(v) || s.lex.words[verb]&base == 0 {
		return
	}
	third := in(subject, "he she it")
	replacement := verb
	switch {
	case verb == "be":
		replacement = map[bool]string{true: "is", false: "are"}[third]
		if subject == "i" {
			replacement = "am"
		}
	case third:
		replacement = s.lex.singular(verb)
	}
	if replacement == "" {
		return
	}
	if first == i+1 {
		actual := s.tokens[first].actual
		replacement = actual[:strings.IndexAny(actual, "'’")] + " " + replacement
	}
	s.emit("FutureInTimeClause", "After “"+conjunction+"”, use the present tense for a future event, without “will”.", first, v, replacement)
}

// “Wanting” and “needing” are left out: “if you are wanting to” is common
// informal usage.
// “If I would have time, I would help you.” The condition takes the past
// tense; “would” belongs to the result. “If you would sign here” is a request.
func (s *grammarScan) conditionalWould(i int) {
	t, subject := s.tokens[i], s.at(i, 1).word
	if t.word != "if" || !s.initial(i) || !in(subject, "i we he she they it") || s.at(i, 2).word != "would" || s.closing(i) != ',' {
		return
	}
	verb := s.at(i, 3).word
	if !s.lower(i+3) || in(verb, "like prefer love only just not") {
		return
	}
	replacement := ""
	switch {
	case verb == "have" && s.lex.isParticiple(s.at(i, 4).word):
		return // “would have known” has its own advisory check
	case verb == "be":
		replacement = "were"
	case s.lex.words[verb]&base != 0:
		if replacement = s.lex.pastForm(verb); replacement == "" && in(verb, invariantVerbs) {
			replacement = verb
		}
	}
	if replacement != "" {
		s.emit("ConditionalWould", "After “if”, use the past tense for an imagined condition; keep “would” for the result.", i+2, i+3, replacement)
	}
}

var stativeBases = map[string]string{"knowing": "know", "belonging": "belong", "consisting": "consist", "seeming": "seem", "preferring": "prefer"}

// “I am knowing the answer.” These verbs describe a state, not an activity.
func (s *grammarScan) stativeProgressive(i int) {
	t, prev := s.tokens[i], s.at(i, -1)
	verb := stativeBases[t.word]
	if verb == "" || !s.lower(i) || s.at(i, 1).word == "" || in(s.at(i, 1).word, "and or") {
		return
	}
	replacement := ""
	switch prev.word {
	case "am", "are":
		replacement = verb
	case "is":
		replacement = verb + "s"
	case "i'm", "you're", "we're", "they're":
		replacement = prev.actual[:strings.IndexAny(prev.actual, "'’")] + " " + verb
	case "he's", "she's", "it's":
		replacement = prev.actual[:strings.IndexAny(prev.actual, "'’")] + " " + verb + "s"
	default:
		return
	}
	s.emit("StativeProgressive", "This verb describes a state and takes the simple form, not “be” with “-ing”.", i-1, i, replacement)
}

// “I am go to school.” “She is work in a bank.” Two readings are possible
// (“go” or “am going”), so the writer chooses.
func (s *grammarScan) beBaseVerb(i int) {
	t, verb := s.tokens[i], s.at(i, 1).word
	if !in(t.word, "am is are was were") || !in(s.at(i, -1).word, "i you we they he she") || !s.subjectPosition(i-1) || !s.lower(i+1) {
		return
	}
	if !in(verb, "go come work study want need know think have make take get see eat drink speak learn understand arrive stay buy sell write wait walk sleep watch listen try play start finish leave do") {
		return
	}
	if !in(s.at(i, 2).word, "to in at on for with the a an my your his her our their this that it him them me us every here there") {
		return
	}
	simple := verb
	switch t.word {
	case "is":
		simple = s.lex.singular(verb)
	case "was", "were":
		simple = s.lex.pastForm(verb)
	}
	ing := s.lex.ing(verb)
	if simple == "" || ing == "" {
		return
	}
	s.emit("BeBaseVerb", "“"+t.word+"” is not followed by a base verb. Use “"+simple+"” or “"+t.word+" "+ing+"”.", i, i+1, "")
}

const commonVerbs = "use do make take go try check add remove change read write start stop keep run test call buy ask look wait move update create delete send talk work play watch see meet learn"

// Verb patterns with one standard form.
func (s *grammarScan) learnerVerbPatterns(i int) {
	t, prev, next := s.tokens[i], s.at(i, -1).word, s.at(i, 1)
	// “Does she likes coffee?” “He doesn't likes it.”
	if in(t.word, "does doesn't") {
		v := i + 1
		negated := t.word == "doesn't"
		if s.at(i, 1).word == "not" {
			v, negated = v+1, true
		}
		subject := pronoun(s.at(i, v-i).word)
		if subject {
			v++
		}
		word := s.at(i, v-i)
		labels := s.lex.words[word.word]
		if (negated || subject) && labels&third != 0 && labels&base == 0 && s.lower(v) && !in(word.word, "is has does") {
			if lemma := s.lex.lemma(word.word); lemma != "" {
				s.emit("DidPast", "Use the base form of the verb after “does”, including questions and negatives.", v, v, lemma)
			}
		}
	}
	// “I am born in 1990.”
	if t.word == "born" && in(prev, "am is are") && in(s.at(i, -2).word, "i he she we they you") && in(next.word, "in on at") && s.at(i, 2).word != "" {
		s.emit("BornPast", "Birth is in the past: use “was born” or “were born”.", i-1, i-1, map[string]string{"am": "was", "is": "was", "are": "were"}[prev])
	}
	// “I enjoy to read.” “She suggested to use a different tool.”
	if in(t.word, "enjoy enjoys enjoyed enjoying avoid avoids avoided avoiding suggest suggests suggested suggesting finish finishes finished recommend recommends recommended consider considers considered") && next.word == "to" {
		verb := s.at(i, 2).word
		labels := s.lex.words[verb]
		// “It is recommended to use” and “users are strongly advised” are
		// passives: an -ed form counts only directly after its subject.
		passive := be(prev) || strings.HasPrefix(t.word, "finish") && in(prev, "the a to") ||
			strings.HasSuffix(t.word, "ed") && !in(prev, "i we you they he she")
		clear := labels&base != 0 && s.lower(i+2) && (labels&noun == 0 || in(verb, commonVerbs)) && !in(verb, "be have")
		if !passive && clear {
			if gerund := s.lex.ing(verb); gerund != "" {
				s.emit("GerundAfterVerb", "This verb is followed by the -ing form, not by “to” and a verb.", i+1, i+2, gerund)
			}
		}
	}
	// “I have 25 years old.”
	if in(t.word, "have has had") && pronoun(prev) && (numeric(next.word) || in(next.word, countWords)) && s.at(i, 2).word == "years" && s.at(i, 3).word == "old" {
		replacement := "are"
		switch {
		case t.word == "had" && in(prev, "i he she it"):
			replacement = "was"
		case t.word == "had":
			replacement = "were"
		case prev == "i":
			replacement = "am"
		case in(prev, "he she it"):
			replacement = "is"
		}
		s.emit("AgeHave", "English states an age with “be”: “I am 25 years old”.", i, i, replacement)
	}
	// “He made me to laugh.” A thing as object can take a purpose (“made it
	// to last”), so only a person counts.
	if in(t.word, "make makes made making") && in(next.word, "me him her us you") && s.at(i, 2).word == "to" {
		verb := s.at(i, 3).word
		if s.lex.words[verb]&base != 0 && s.lower(i+3) && !in(verb, "order measure last") {
			s.emit("MakeToDo", "Use the base verb directly after “make” and its object, without “to”.", i+2, i+3, s.tokens[i+3].actual)
		}
	}
	// “I can't to come.”
	if in(t.word, "can't cannot couldn't shouldn't mustn't") && pronoun(prev) && next.word == "to" && s.lex.words[s.at(i, 2).word]&base != 0 && s.lower(i+2) && s.at(i, 2).word != "be" {
		s.emit("ModalVerbForm", "A modal verb takes the base form without “to”.", i+1, i+2, s.tokens[i+2].actual)
	}
	// “He told that he was tired.” “Tell” names the listener; “say” does not.
	if in(t.word, "told tell tells") && next.word == "that" && pronoun(s.at(i, 2).word) && s.finite(i+3) && !be(prev) && !in(prev, "been being get got gets") && prev != "" {
		s.emit("TellSay", "“Tell” needs the person told. Without one, use “say”.", i, i, map[string]string{"told": "said", "tell": "say", "tells": "says"}[t.word])
	}
	// “I want that you help me.” “Want” takes an object and an infinitive.
	if in(t.word, "want wants wanted") && next.word == "that" && pronoun(s.at(i, 2).word) && s.at(i, 2).word != "it" {
		verb := s.at(i, 3).word
		lemma := verb
		if s.lex.words[verb]&base == 0 {
			lemma = s.lex.lemma(verb)
		}
		object := map[string]string{"i": "me", "you": "you", "he": "him", "she": "her", "we": "us", "they": "them"}[s.at(i, 2).word]
		if lemma != "" && s.lower(i+3) && !modal(verb) && !be(verb) {
			s.emit("WantThat", "“Want” takes a person and “to” with a verb, not a “that” clause.", i+1, i+3, object+" to "+lemma)
		}
	}
	// “There have many people.”
	if t.word == "there" && s.initial(i) && in(next.word, "have has had") {
		amount := s.at(i, 2).word
		if in(amount, "a an one much") {
			s.emit("ThereHave", "English says that something exists with “there is” or “there are”.", i+1, i+1, map[bool]string{true: "was", false: "is"}[next.word == "had"])
		} else if in(amount, "many some no two three four five six seven eight nine ten lots several few more enough") {
			s.emit("ThereHave", "English says that something exists with “there is” or “there are”.", i+1, i+1, map[bool]string{true: "were", false: "are"}[next.word == "had"])
		}
	}
}
