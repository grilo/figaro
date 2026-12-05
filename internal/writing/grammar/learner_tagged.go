package grammar

// Checks that need the reading a word has in its sentence. They run only when
// the lexicon has a tagger, and each also requires the dictionary to allow the
// reading the tagger chose: a tagger trained on edited prose mislabels some
// words in sentences that contain an error.

const uniqueNouns = "door window bathroom kitchen toilet fridge oven floor ceiling roof station airport sun moon sky"

// Any verb may precede these, so the list holds everyday things only. Words
// that technical writing uses bare as names (“we use map”, “return error”,
// “run test”) stay with the marker check and its short list of verbs.
const taggedCountableNouns = professionNouns + " " + uniqueNouns + " person man woman child boy girl friend car house phone computer laptop ticket bike dog cat chair bag cup bottle picture photo song letter book movie film gift umbrella sandwich apple pen pencil restaurant hotel shop building bridge river mountain lake garden tree flower taxi bus train jacket coat shirt hat camera bicycle guitar knife fork spoon plate mirror lamp sofa newspaper magazine dictionary notebook wallet passport visa appointment reservation apartment museum bank hospital"

// After these adjectives the noun is already identified, so it takes “the”.
const definiteAdjectives = "current same first second third main only whole entire previous following right wrong latest original final"

const collectiveNouns = "series species means fish sheep deer aircraft police staff team family group lot number couple pair majority minority crew class government public people committee company band audience council board jury press data media rest"

func (s *grammarScan) taggedErrors(i int) {
	if s.lex.tagger == nil {
		return
	}
	s.missingBe(i)
	s.taggedMissingArticle(i)
	s.nounSubjectVerb(i)
}

const predicateAdjectives = "happy sad ready sure sorry late busy sick ill afraid glad proud angry hungry thirsty nervous right wrong tall young old rich poor beautiful nice good bad fine okay expensive cheap important difficult easy hot cold big small responsible"

const personNouns = "brother sister mother father mom dad parent son daughter wife husband friend girlfriend boyfriend uncle aunt cousin grandmother grandfather boss teacher manager colleague neighbour neighbor doctor student child kid baby boy girl man woman person guy"

func beFor(subject string) string {
	switch subject {
	case "i":
		return "am"
	case "he", "she", "it":
		return "is"
	}
	return "are"
}

// “She very happy.” “He a doctor.” “They in the kitchen.” “She going to
// school.” A sentence with a subject and a predicate but no verb.
func (s *grammarScan) missingBe(i int) {
	t := s.tokens[i]
	if !pronoun(t.word) || !s.initial(i) || t.pos != "PRP" || s.sentenceMark(i) == '?' {
		return
	}
	j := i + 1
	for n := 0; n < 2 && in(s.at(i, j-i).word, "very really so too quite also still not always never just"); n++ {
		j++
	}
	word, next := s.at(i, j-i), s.at(i, j-i+1).word
	if word.word == "" || !s.lower(j) {
		return
	}
	predicate := false
	switch {
	case in(word.word, predicateAdjectives):
		predicate = s.ends(j) || in(next, "for to about with at in on that today now again and but because")
	case in(word.word, "tired excited worried bored interested scared surprised confused married") && j > i+1:
		// “I tired of waiting” is a verb; an intensifier shows the adjective.
		predicate = s.ends(j) || in(next, "today now again and but because about")
	case j == i+1 && in(word.word, "a an") && s.pos(j+1) != "" && in(s.pos(j+1), "NN JJ"):
		predicate = true
	case j == i+1 && in(word.word, "in at from") && in(next, "the a my your his her our their"), j == i+1 && word.word == "from" && next != "" && s.at(i, j-i+1).actual != next:
		// A place, not a date: “Ana and I on Friday” is a list of people.
		predicate = true
	case word.pos == "VBG" && s.lex.words[word.word]&gerund != 0 && next != "" && j == i+1:
		predicate = true
	}
	if predicate && s.verbless(i, j) {
		// The span takes the next word too, so that a lone capital “I” is not
		// read as text written in capitals.
		s.emit("MissingBe", "This sentence has no verb. Add a form of “be” after the subject.", i, i+1, subjectText(t)+" "+beFor(t.word)+" "+s.tokens[i+1].actual)
	}
}

// subjectBefore reports a pronoun subject earlier in the clause, with nothing
// but auxiliaries, adverbs and other verbs between it and the verb at v.
func (s *grammarScan) subjectBefore(v int) bool {
	for k := 1; k <= 5; k++ {
		w := s.at(v, -k)
		if w.word == "" {
			return false
		}
		if in(w.word, subjectWords) || in(w.pos, "NN NNS") && s.nounSubject(v-k) {
			return true
		}
		if !(verbTag(w.pos) || in(w.pos, "MD RB TO") || be(w.word) || modal(w.word) || in(w.word, "do does did have has had not to going")) {
			return false
		}
	}
	return false
}

// “Can you open window?” “I will call doctor tomorrow.” “She is wearing
// jacket.” The marker check knows a short list of verbs; with a tagger any
// verb after a subject counts. Without a subject it may be a note (“Call
// doctor”), which is left alone.
func (s *grammarScan) taggedMissingArticle(i int) {
	t := s.tokens[i]
	// “Where is bathroom?”
	if in(t.word, "is was") && s.at(i, -1).word == "where" && s.initial(i-1) && s.everydayAt(i+1) && s.lower(i+1) && s.ends(i+1) {
		s.emit("MissingArticle", articleMessage, i+1, i+1, "the "+s.tokens[i+1].actual)
		return
	}
	if !verbTag(t.pos) || be(t.word) || modal(t.word) || s.lex.words[t.word]&(base|third|past|gerund|participle) == 0 || !s.subjectBefore(i) {
		return
	}
	// “I watched interesting documentary”: a participle after another verb
	// describes the noun; it is not a second verb.
	if before := s.at(i, -1); in(t.pos, "VBG VBN") && verbTag(before.pos) && !be(before.word) && !in(before.word, "have has had having") {
		return
	}
	j := i + 1
	// “He showed me photo.” Before a noun “her” is a possessive (“meet her
	// friend”), so it never counts as the person something is given to.
	if in(s.at(i, 1).word, "me him us them you") && in(t.word, ditransitiveVerbs) {
		j++
	}
	// “He went to coffee shop”: the tagger read the first noun as a verb.
	if s.at(i, -1).word == "to" && s.lex.words[t.word]&singularNoun != 0 && placeVerb(s.at(i, -2).word, "to") {
		return
	}
	first := j
	described := false
	// “We need bigger table.” A comparative describes as an adjective does.
	for n := 0; n < 2 && in(s.pos(j), "JJ JJR") && s.at(i, j-i).word != "" && s.lex.words[s.at(i, j-i).word]&adjective != 0 && !s.everydayAt(j) &&
		!in(s.at(i, j-i).word, "little much many more less fewer enough other another some any no every each all both such own last next past previous following"); n++ {
		j, described = j+1, true
	}
	head := s.at(i, j-i)
	// The tagger reads some nouns after a verb as adjectives (“adopted puppy”);
	// the dictionary decides when it has no adjective reading.
	nominal := head.pos == "NN" || head.pos == "JJ" && s.lex.words[head.word]&adjective == 0
	if !s.everydayAt(j) || !nominal || !s.lower(j) || !s.lower(first) {
		return
	}
	dated := s.pastMarker(j+1) > 0 || in(s.at(i, j-i+1).word, "last every this next")
	if bareIdiom(t.word, head.word, described) || !(s.headEnds(j, described) || dated) {
		return
	}
	replacement, alternatives := s.articleFor(first, j, described)
	s.emit("MissingArticle", articleMessage, first, first, replacement, alternatives...)
}

// “My brother go to school.” “The students goes home early.” “Yesterday my
// brother go to school.” A noun subject at the start of a sentence, directly
// followed by a verb whose form does not fit it.
func (s *grammarScan) nounSubjectVerb(i int) {
	t := s.tokens[i]
	afterMarker := s.afterPastMarker(i)
	if !in(t.word, "the this that my your his her our their") || !s.initial(i) && !afterMarker {
		return
	}
	h := i + 1
	for n := 0; n < 2 && s.pos(h) == "JJ" && s.lex.words[s.at(i, h-i).word]&adjective != 0; n++ {
		h++
	}
	head, verb := s.at(i, h-i), s.at(i, h-i+1)
	if head.word == "" || verb.word == "" || !s.lower(h) || !s.lower(h+1) || possessive(head.word) {
		return
	}
	labels, verbLabels := s.lex.words[head.word], s.lex.words[verb.word]
	singular := head.pos == "NN" && labels&singularNoun != 0 && labels&pluralNoun == 0
	plural := head.pos == "NNS" && labels&pluralNoun != 0 && labels&singularNoun == 0
	verbal := in(verb.pos, "VB VBP VBZ")
	// A tagger that sees a bare verb after a noun often reads two nouns. When
	// nothing else in the sentence can be its verb, the dictionary decides,
	// for a person as subject or after a time that opens the sentence.
	if !verbal && labels&singularNoun != 0 && labels&pluralNoun == 0 && verbLabels&base != 0 && (afterMarker || in(head.word, personNouns)) && s.verbless(i, h+1) {
		singular, verbal = true, true
	}
	// What follows a verb is its object or complement, never another verb or
	// a noun: “the team lead approves”, “the report cover page”.
	after := s.at(i, h-i+2)
	object := after.word == "" && s.ends(h+1) || in(after.pos, "DT PRP$ IN TO RB PRP CD") || in(after.word, "the a an my your his her our their to in at on with for every us me him them")
	if !object || be(verb.word) || modal(verb.word) || in(verb.word, "do does did have has had") {
		return
	}
	if afterMarker {
		if verbal && (singular || plural) {
			if replacement := s.presentAsPast(h + 1); replacement != "" {
				s.emit("PastTimeTense", "Use the past tense with a finished time such as “yesterday” or “last week”.", h+1, h+1, replacement)
			}
		}
		return
	}
	const message = "Match the verb to this singular or plural noun subject."
	// A collective noun takes either number (“the staff work”).
	if in(head.word, collectiveNouns) {
		return
	}
	switch {
	case singular && verbal && verb.pos != "VBZ" && verbLabels&base != 0 && verbLabels&(third|past) == 0 && irregularLemmas[verb.word] == "" && !in(verb.word, invariantVerbs):
		if replacement := s.lex.singular(verb.word); replacement != "" {
			s.emit("NounSubjectAgreement", message, h+1, h+1, replacement)
		}
	case plural && verb.pos == "VBZ" && verbLabels&third != 0 && verbLabels&base == 0:
		if replacement := s.lex.lemma(verb.word); replacement != "" {
			s.emit("NounSubjectAgreement", message, h+1, h+1, replacement)
		}
	}
}
