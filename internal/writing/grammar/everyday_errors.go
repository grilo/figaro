package grammar

import "strings"

// Policy 11 adds everyday errors found by seeding common mistakes into fresh
// notes. Each check needs a reviewed cue on both sides of the word and
// abstains without it: the same spellings are valid words in other contexts.
func (s *grammarScan) everydayErrors(i int) {
	s.looseLose(i)
	s.effectVerb(i)
	s.whoseWhos(i)
	s.yourContext(i)
	s.subjectVerbForms(i)
	s.quantifierOfAgreement(i)
	s.objectPronounSubject(i)
	s.reasonIsBecause(i)
	s.pluralApostrophe(i)
	s.pastPassed(i)
	s.whomWho(i)
	s.modalVerbForm(i)
	s.learnerPhrases(i)
	s.moreComparative(i)
	s.everyPlural(i)
	s.quantityPlural(i)
	s.comparisonThan(i)
	s.excessTo(i)
}

// uncapitalized also accepts a curly apostrophe, which lower() does not.
func (s *grammarScan) uncapitalized(i int) bool {
	return i >= 0 && i < len(s.tokens) && s.tokens[i].actual == strings.ToLower(s.tokens[i].actual)
}

const loseObjects = "my your his her our their its it them you me him us weight track sight hope money time control interest focus faith touch patience confidence data access customers users everything anything"

// “loose” is an adjective and a rare verb meaning release. After a verb
// governor and before something one can be deprived of, “lose” is meant.
func (s *grammarScan) looseLose(i int) {
	t, prev, next := s.tokens[i], s.at(i, -1).word, s.at(i, 1).word
	if !s.lower(i) && !s.initial(i) {
		return
	}
	replacement := ""
	switch t.word {
	case "loose":
		governed := in(prev, "to will would might could can may should must don't doesn't didn't won't not never cannot can't i you we they i'll you'll we'll they'll he'll she'll")
		// The reviewed noun complements of “to loose” already have a check.
		reviewed := prev == "to" && in(s.complementWord(i), "game games job jobs file files money time weight opportunity chance chances life lives")
		if governed && in(next, loseObjects) && !reviewed {
			replacement = "lose"
		}
	case "loosing":
		if in(next, loseObjects+" the a all this that") || in(prev, "am is are was were be been keep keeps kept") && s.terminal(i) {
			replacement = "losing"
		}
	case "looses":
		if in(prev, "he she it who that which") && in(next, loseObjects+" the a") {
			replacement = "loses"
		}
	}
	if replacement != "" {
		s.emit("ToLoseTooLoose", "Use “lose” when the meaning is to misplace or be deprived of something.", i, i, replacement)
	}
}

// “This will not effect our plans”: a negated or modal verb slot before a
// possessed result. “To effect a change” (bring about) names its result
// directly and keeps “effect”.
func (s *grammarScan) effectVerb(i int) {
	t, prev := s.tokens[i], s.at(i, -1).word
	if t.word != "effect" || !s.lower(i) {
		return
	}
	slot := modal(prev) || in(prev, "won't wouldn't can't cannot couldn't doesn't don't didn't") || prev == "not" && (modal(s.at(i, -2).word) || in(s.at(i, -2).word, "does do did"))
	if !slot || !in(s.at(i, 1).word, "our your my their his her the") {
		return
	}
	if in(s.at(i, 2).word, "plans plan results sales health quality performance schedule budget outcome work ability decision") {
		s.emit("NounVerbConfusion", "Use “affect” when the intended meaning is to influence something.", i, i, "affect")
	}
}

// “Who's book is this?” needs the possessive; “Whose going to fix this?” needs
// the contraction of “who is”.
func (s *grammarScan) whoseWhos(i int) {
	t, next, after := s.tokens[i], s.at(i, 1).word, s.at(i, 2).word
	switch t.word {
	case "who's":
		labels := s.lex.words[next]
		if next == "" || !s.lower(i+1) || labels&(singularNoun|pluralNoun) == 0 || labels&(gerund|participle|past|adverb) != 0 {
			return
		}
		if in(next, "there here that this next first last who what going coming been got not in on at to up out back home right left ready responsible") {
			return
		}
		if in(after, "is are was were will did does do has have had") {
			s.emit("WhoseWhos", "Use “whose” to ask or say who something belongs to.", i, i, "whose")
		}
	case "whose":
		contraction := next == "going" && after == "to" || in(next, "gonna been") ||
			next == "coming" && (after == "" || in(after, "to with for over back along tonight today tomorrow")) ||
			next == "got" && in(after, "a an the to") || next == "responsible" && after == "for" ||
			in(next, "the a an") && s.initial(i)
		if contraction {
			s.emit("WhoseWhos", "Use “who's” for “who is” or “who has”.", i, i, "who's")
		}
	}
}

// Three reviewed slots the broader your/you're checks do not reach.
func (s *grammarScan) yourContext(i int) {
	t, prev, next := s.tokens[i], s.at(i, -1).word, s.at(i, 1).word
	switch t.word {
	case "you're":
		// “Is this you're coat?”
		if in(prev, "this that") && be(s.at(i, -2).word) && s.nominalHead(i+1) == i+1 && s.terminal(i+1) {
			s.emit("PossessiveYour", "Use the possessive form before this noun phrase.", i, i, "your")
		}
	case "you":
		// “Thanks for you help.”
		thanks := prev == "for" && in(s.at(i, -2).word, "thanks thank you")
		if thanks && in(next, "help time support patience feedback reply response email message interest attention understanding consideration cooperation kindness advice input effort order letter call") &&
			(s.terminal(i+1) || s.followedByComma(i+1) || in(s.at(i, 2).word, "with on in and today yesterday again so")) {
			s.emit("PossessiveYour", "Use the possessive form before this noun phrase.", i, i, "your")
		}
	case "your":
		// “I hope your well.”
		if in(prev, "hope hopes hoped think guess bet glad") && in(next, "well okay ok doing") &&
			(s.terminal(i+1) || s.followedByComma(i+1) || in(s.at(i, 2).word, "and today now too well fine okay")) {
			s.emit("YourPredicateAdjective", "Use the subject and verb contraction for this predicate.", i, i, "you're")
		}
	}
}

// Subject and verb forms that are never standard after a clause-initial
// subject: “he don't”, “we was”, “I seen”, “people is”, “the news are”.
func (s *grammarScan) subjectVerbForms(i int) {
	t, next := s.tokens[i], s.at(i, 1)
	if next.word == "" {
		return
	}
	if s.subjectPosition(i) {
		if in(t.word, "he she it") && next.word == "don't" {
			s.emit("PronounVerbAgreement", "Use “doesn't” with this pronoun.", i+1, i+1, "doesn't")
		}
		if in(t.word, "we they you") && in(next.word, "was wasn't") {
			s.emit("PronounInflectionBe", "Match the past-tense form of “be” to the subject.", i+1, i+1, map[string]string{"was": "were", "wasn't": "weren't"}[next.word])
		}
	}
	// A coordinated or embedded subject can still be followed by a participle
	// (“Have you and I seen this?”), so only a clause opener counts here.
	if in(t.word, "i we you they he she") && (s.initial(i) || in(s.at(i, -1).word, "but so because when if then since")) {
		after, replacement := s.at(i, 2).word, ""
		switch next.word {
		case "seen":
			if after != "" && !in(after, "as by") {
				replacement = "saw"
			}
		case "done":
			if in(after, "it that this the a my nothing everything something what all") {
				replacement = "did"
			}
		case "been":
			if after != "" {
				replacement = "have been"
				if in(t.word, "he she") {
					replacement = "has been"
				}
			}
		}
		if replacement != "" {
			s.emit("BareParticiple", "A past participle needs “have” or “has”; otherwise use the simple past.", i+1, i+1, replacement)
		}
	}
	opening := s.initial(i) || s.at(i, -1).word == "the" && s.initial(i-1)
	if t.word == "people" && opening {
		if replacement := map[string]string{"is": "are", "was": "were", "has": "have"}[next.word]; replacement != "" {
			s.emit("NounSubjectAgreement", "Use a plural verb with “people”.", i+1, i+1, replacement)
		}
	}
	if t.word == "news" && opening {
		if replacement := map[string]string{"are": "is", "were": "was", "have": "has"}[next.word]; replacement != "" {
			s.emit("NounSubjectAgreement", "Use a singular verb with “news”.", i+1, i+1, replacement)
		}
	}
}

// “Each of the students have a laptop”: the subject is “each” or “one”, not
// the plural noun inside the “of” phrase.
func (s *grammarScan) quantifierOfAgreement(i int) {
	t := s.tokens[i]
	if !in(t.word, "each one") || !s.initial(i) || s.at(i, 1).word != "of" {
		return
	}
	j := i + 2
	if in(s.at(i, 2).word, "the these those my our your their his her its") {
		j++
	}
	head := -1
	if j == i+2 && in(s.at(i, 2).word, "them us") {
		head = j
	}
	for n := 0; head < 0 && n < 3; n++ {
		w := s.at(i, j+n-i).word
		labels := s.lex.words[w]
		if w == "" || !s.lower(j+n) {
			return
		}
		if labels&pluralNoun != 0 && labels&singularNoun == 0 {
			head = j + n
		} else if labels&(adjective|noun) == 0 {
			return
		}
	}
	if head < 0 {
		return
	}
	replacement := map[string]string{"have": "has", "are": "is", "were": "was", "do": "does", "don't": "doesn't", "aren't": "isn't", "weren't": "wasn't", "haven't": "hasn't"}[s.at(head, 1).word]
	if replacement != "" {
		s.emit("NounSubjectAgreement", "Use a singular verb: the subject is “"+t.word+"”, not the plural after “of”.", head+1, head+1, replacement)
	}
}

// “Me and him went”, “Her and I went”: object pronouns in a compound subject.
func (s *grammarScan) objectPronounSubject(i int) {
	t, second := s.tokens[i], s.at(i, 2).word
	if !s.initial(i) || s.at(i, 1).word != "and" || !s.subjectVerb(i+3) {
		return
	}
	subject := map[string]string{"him": "he", "her": "she", "them": "they"}
	replacement := ""
	if t.word == "me" && subject[second] != "" {
		replacement = subject[second] + " and I"
	} else if subject[t.word] != "" && in(second, "i me") {
		replacement = subject[t.word] + " and I"
	}
	if replacement != "" {
		s.emit("SubjectPronoun", "Use subject pronouns in this compound subject, with “I” last.", i, i+2, replacement)
	}
}

func (s *grammarScan) reasonIsBecause(i int) {
	t, prev := s.tokens[i], s.at(i, -1).word
	if t.word != "because" || !in(prev, "is was") {
		return
	}
	if s.at(i, -2).word != "reason" && !(s.at(i, -2).word == "why" && s.at(i, -3).word == "reason") {
		return
	}
	replacement := "that"
	if s.at(i, 1).word == "of" {
		replacement = "" // “the reason is that of cost” is not a sentence; explain only.
	}
	s.emit("ReasonIsBecause", "“The reason is” already says why. Use “that”, or drop “the reason is”.", i, i, replacement)
}

// “The apple's are fresh”: a possessive cannot be the subject of a plural verb
// after a plain determiner. An elliptical possessive (“Ana's are newer”, “my
// brother's are older”) has a name or a possessive determiner and abstains.
func (s *grammarScan) pluralApostrophe(i int) {
	t := s.tokens[i]
	stem, ok := strings.CutSuffix(t.word, "'s")
	if !ok || !s.uncapitalized(i) || !in(s.at(i, 1).word, "are were") {
		return
	}
	if !in(s.at(i, -1).word, "the these those some many several all both few two three four five six seven eight nine ten most") {
		return
	}
	if plural := s.lex.plural(stem); plural != "" {
		s.emit("PluralApostrophe", "A plural takes no apostrophe; “'s” marks possession or a contraction.", i, i, plural)
	}
}

func (s *grammarScan) pastPassed(i int) {
	t, prev, next := s.tokens[i], s.at(i, -1).word, s.at(i, 1).word
	switch t.word {
	case "past":
		subject := pronoun(prev) && s.subjectPosition(i-1) && in(next, "the a an his her my our their your me him us them it all every")
		perfect := in(prev, "has have had") && (s.terminal(i) || s.followedByComma(i) || in(next, "since and by") || s.lex.words[next]&adverb != 0 && s.lex.words[next]&noun == 0)
		if subject || perfect {
			s.emit("PastPassed", "Use “passed”, the verb; “past” is a noun, adjective or preposition.", i, i, "passed")
		}
	case "passed":
		motion := in(prev, "walk walks walked walking run runs ran running drive drives drove driving go goes went going move moved slip slipped rush rushed stroll strolled march marched fly flew ride rode squeeze squeezed push pushed")
		if motion && in(next, "the a an my his her our their your me him us them it this that") {
			s.emit("PastPassed", "Use “past” after a verb of motion; “passed” is itself a verb.", i, i, "past")
		}
	}
}

// “Whom is coming?”: the pronoun is the subject of the verb that follows.
func (s *grammarScan) whomWho(i int) {
	t, next, after := s.tokens[i], s.at(i, 1).word, s.at(i, 2).word
	if t.word != "whom" || !s.initial(i) || next == "" {
		return
	}
	progressive := in(next, "is are was were") && (s.lex.words[after]&gerund != 0 || in(after, "responsible there here ready next"))
	// “Whom has he invited?” and “Whom does it help?” keep the object.
	lexical := in(next, "wants needs knows thinks goes comes lives works likes cares")
	if progressive || lexical {
		s.emit("WhomWho", "Use “who” for the subject of a verb; “whom” is an object.", i, i, "who")
	}
}

// After a modal verb the next verb is a bare base form: “should have”, “can
// sing”, “must go”. A pronoun subject shows the modal is not a noun (“his
// will has been read”, “May has 31 days”).
func (s *grammarScan) modalVerbForm(i int) {
	t, prev, next := s.tokens[i], s.at(i, -1).word, s.at(i, 1)
	// “will goes” and “shall has” already have the port's advisory check.
	if !modal(t.word) || in(t.word, "will shall") || !pronoun(prev) || !s.lower(i) || next.word == "" {
		return
	}
	labels := s.lex.words[next.word]
	switch {
	case next.word == "has":
		s.emit("ModalVerbForm", "Use the base form “have” after a modal verb.", i+1, i+1, "have")
	case next.word == "to" && in(t.word, "must should can could") && s.at(i, 2).word != "be" && s.lex.words[s.at(i, 2).word]&base != 0 && s.lower(i+2) && !s.ellipticalModal(i):
		s.emit("ModalVerbForm", "A modal verb takes the base form without “to”.", i+1, i+2, s.at(i, 2).actual)
	case labels&third != 0 && labels&base == 0 && !in(next.word, "is does"):
		if lemma := s.lex.lemma(next.word); lemma != "" {
			s.emit("ModalVerbForm", "Use the base form of the verb after a modal verb.", i+1, i+1, lemma)
		}
	}
}

// A person who “is” something: “I'm”, “she is”, optionally with one adverb.
func (s *grammarScan) personBe(j int) bool {
	if in(s.at(j, 0).word, "not very really so also still quite") {
		j--
	}
	w := s.at(j, 0).word
	return in(w, "i'm we're they're you're he's she's") || in(w, "am is are was were") && in(s.at(j, -1).word, "i we they you he she")
}

// Constructions carried over from other languages. Each has no standard
// reading in the reviewed slot.
func (s *grammarScan) learnerPhrases(i int) {
	t, prev, next := s.tokens[i], s.at(i, -1).word, s.at(i, 1).word
	switch t.word {
	case "agree", "disagree":
		// “I am not agree with this.”
		if negated := s.at(i, -2).word; prev == "not" && in(negated, "am is are was were") && s.at(i, -3).word != "" {
			do := map[string]string{"am": "do", "are": "do", "is": "does", "was": "did", "were": "did"}[negated]
			s.emit("BeAgree", "“Agree” is a verb here and takes “do”, not a form of “be”.", i-2, i, do+" not "+t.word)
		}
		if in(prev, "am is are was were") && s.at(i, -2).word != "" && (s.terminal(i) || s.followedByComma(i) || in(next, "with to that on about")) {
			replacement := t.word
			if prev == "is" {
				replacement += "s"
			} else if in(prev, "was were") {
				replacement += "d"
			}
			s.emit("BeAgree", "“Agree” is a verb here and takes no form of “be”.", i-1, i, replacement)
		}
	case "of":
		if in(prev, "depend depends depended depending") && next != "" {
			s.emit("DependOn", "Use “on” after “depend”.", i, i, "on")
		}
	case "interesting":
		if next == "in" && s.personBe(i-1) {
			s.emit("InterestingInterested", "Use “interested” for how a person feels; “interesting” describes the thing.", i, i, "interested")
		}
	case "me", "us", "him", "them":
		if in(prev, "explain explains explained explaining say says said") && in(next, "how what why that the a an this his her it everything something when where about my your our their") {
			s.emit("ExplainTo", "This verb needs “to” before the person it addresses.", i, i, "to "+t.word)
		}
		if in(prev, "borrow borrows borrowed") && in(next, "a an the your some his my her their money one two") {
			s.emit("BorrowLend", "Use “lend” for giving something for a time; “borrow” is receiving it.", i-1, i-1, map[string]string{"borrow": "lend", "borrows": "lends", "borrowed": "lent"}[prev])
		}
	case "thanks":
		if s.initial(i) && next == "god" && (s.terminal(i+1) || s.followedByComma(i+1) || s.at(i, 2).word != "") {
			s.emit("ThankGod", "The expression is “Thank God”.", i, i, "thank")
		}
	case "women":
		// “They felt that women should…”, “things that women can do”: before
		// a verb “that” introduces a clause.
		if in(prev, "a another one this that each every") && (s.terminal(i) || in(next, "who with from named called") || s.finite(i+1) && prev != "that") {
			s.emit("AWomen", "Use the singular “woman” after this word.", i, i, "woman")
		}
	case "bare":
		if next == "with" && in(s.at(i, 2).word, "me us him her them") {
			s.emit("BearWith", "Use “bear” for patience: “bear with me”.", i, i, "bear")
		}
	}
}

var comparativeForms = map[string]string{"easy": "easier", "big": "bigger", "small": "smaller", "fast": "faster", "cheap": "cheaper",
	"old": "older", "young": "younger", "tall": "taller", "short": "shorter", "hard": "harder", "nice": "nicer", "happy": "happier",
	"simple": "simpler", "quick": "quicker", "slow": "slower", "large": "larger", "strong": "stronger", "weak": "weaker",
	"high": "higher", "low": "lower", "long": "longer", "early": "earlier", "safe": "safer", "busy": "busier", "funny": "funnier",
	"heavy": "heavier", "clean": "cleaner", "rich": "richer", "poor": "poorer", "smart": "smarter", "close": "closer", "wide": "wider",
	"thin": "thinner", "thick": "thicker", "soft": "softer", "loud": "louder", "quiet": "quieter", "sad": "sadder"}

// “more easy to use”: a predicate adjective that forms its comparative with
// “-er”. Before a noun “more” counts things (“more small businesses”), so the
// check needs a linking verb before and the end of the phrase after.
func (s *grammarScan) moreComparative(i int) {
	t, prev := s.tokens[i], s.at(i, -1).word
	form := comparativeForms[s.at(i, 1).word]
	if t.word != "more" || form == "" || !s.lower(i+1) {
		return
	}
	if !copular(prev) && !in(prev, "seems seemed looks looked feels felt becomes became get gets got getting much even far lot bit little slightly somewhat") {
		return
	}
	if s.terminal(i+1) || s.followedByComma(i+1) || in(s.at(i, 2).word, "than to and or but for") {
		s.emit("MoreComparative", "This adjective forms its comparative with “-er”.", i, i+1, form)
	}
}

var irregularSingulars = map[string]string{"children": "child", "men": "man", "women": "woman", "teeth": "tooth", "feet": "foot", "mice": "mouse"}

// “I have two brother.” “Many student came late.” “These book are new.” A
// word for more than one takes a plural noun. The noun must be a reviewed
// everyday countable noun that ends its phrase: “a two car garage”, “ten
// minute walk” and “many student loans” describe another noun.
func (s *grammarScan) quantityPlural(i int) {
	t, prev := s.tokens[i], s.at(i, -1).word
	quantity := in(t.word, "many several various numerous these those two three four five six seven eight nine ten eleven twelve") ||
		t.word == "few" && prev == "a" ||
		t.word == "of" && (prev == "lots" || in(prev, "lot couple number") && s.at(i, -2).word == "a")
	if !quantity || !s.lower(i) && !s.initial(i) || s.followedByHyphen(i) || in(prev, "a an the this that one") && !in(t.word, "few of") {
		return
	}
	j := i + 1
	for n := 0; n < 2; n++ {
		w := s.at(i, j-i).word
		if w == "" || s.lex.words[w]&adjective == 0 || s.lex.words[w]&countable != 0 || !s.lower(j) {
			break
		}
		j++
	}
	head, after := s.at(i, j-i), s.at(i, j-i+1).word
	labels := s.lex.words[head.word]
	if head.word == "" || !s.lower(j) || labels&countable == 0 || labels&pluralNoun != 0 || s.followedByHyphen(j) ||
		in(head.word, "kind sort type pair dozen foot pound stone head fish sheep deer series species") {
		return
	}
	closes := after == "" && s.ends(j) || s.finite(j+1) && (s.lex.words[after]&noun == 0 || s.lex.pastLike(after)) || be(after) || modal(after) ||
		in(after, "in of on at for with from to by about near who that which but because when while so than last every yesterday today tomorrow now ago here there") ||
		// “two brother and one sister”, but not “many bus and metro passes”.
		in(after, "and or") && in(s.at(i, j-i+2).word, "a an the my your his her our their one two three four five six some many several i we you he she they it")
	// “a lot of building has been done”: the activity, not a countable thing.
	if !closes || t.word == "of" && labels&gerund != 0 {
		return
	}
	// “several rule of thumbs” has its own correction.
	if after == "of" && in(s.at(i, j-i+2).word, "thumb thumbs") {
		return
	}
	s.emit("QuantityPlural", "Use a plural noun after a word for more than one.", j, j, s.lex.plural(head.word))
}

// “Every students must sign”: “every” and “each” take a singular noun.
func (s *grammarScan) everyPlural(i int) {
	t, next := s.tokens[i], s.at(i, 1)
	if !in(t.word, "every each") || next.word == "" || !s.lower(i+1) || in(next.word, "others means series species headquarters crossroads news works barracks") {
		return
	}
	// A plural possessive (“each employees' badge”) is a different error.
	if next.to < len(s.chars) && strings.ContainsRune("'’", s.chars[next.to]) {
		return
	}
	singular := irregularSingulars[next.word]
	labels := s.lex.words[next.word]
	if singular == "" && labels&pluralNoun != 0 && labels&singularNoun == 0 {
		for _, candidate := range []string{strings.TrimSuffix(next.word, "s"), strings.TrimSuffix(next.word, "es"), strings.TrimSuffix(next.word, "ies") + "y"} {
			if candidate != next.word && s.lex.plural(candidate) == next.word {
				singular = candidate
				break
			}
		}
	}
	if singular == "" {
		return
	}
	after := s.at(i, 2).word
	if s.terminal(i+1) || s.followedByComma(i+1) || s.finite(i+2) || in(after, "in of on at who that which with from") {
		s.emit("EveryPlural", "Use a singular noun after “every” or “each”.", i+1, i+1, singular)
	}
}

// Comparisons the narrower “then/than” check does not reach.
func (s *grammarScan) comparisonThan(i int) {
	t, prev, next := s.tokens[i], s.at(i, -1).word, s.at(i, 1).word
	if t.word != "then" || next == "" || !s.lower(i) {
		return
	}
	rather := s.at(i, -2).word == "rather" && s.lex.words[prev]&base != 0 && s.lex.words[next]&base != 0
	other := prev == "other" && in(next, "that this the a an those these my our your his her their")
	comparative := in(prev, "better worse more less fewer greater bigger smaller taller shorter higher lower older younger cheaper faster slower stronger safer easier harder sooner later earlier nearer longer wider closer") &&
		in(next, "nothing anything everything nobody anyone most last normal average half any all")
	if rather || other || comparative {
		s.emit("ThenThan", "Use “than” to introduce the other side of this comparison.", i, i, "than")
	}
}

// “This is to much”: excess, not direction.
func (s *grammarScan) excessTo(i int) {
	t, prev, next := s.tokens[i], s.at(i, -1).word, s.at(i, 1).word
	if t.word != "to" || !in(next, "much many") || !in(prev, "is are was were it's that's way far") {
		return
	}
	after := s.at(i, 2).word
	counted := s.lex.words[after]&noun != 0 && (s.terminal(i+2) || in(s.at(i, 3).word, "in for to and here today now on at"))
	if s.terminal(i+1) || s.followedByComma(i+1) || in(after, "for to of and") || counted {
		s.emit("ToTwoToo", "Use “too” when you mean excessively.", i, i, "too")
	}
}

// ellipticalModal reports “as fast as he can”, “whatever I can”, “all she
// could”: the verb is left out, and a following “to” states a purpose.
func (s *grammarScan) ellipticalModal(i int) bool {
	for back := 2; back <= 4; back++ {
		if in(s.at(i, -back).word, "as whatever what everything anything all best most") {
			return true
		}
	}
	return false
}
