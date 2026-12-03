package grammar

import "strings"

// Articles. English requires one before a singular countable noun; whether a
// noun is countable is a lexical fact, so these checks use reviewed lists and
// a slot (a subject and verb before, the end of the phrase after) where a bare
// noun has no other reading. Headlines and note-style fragments have no such
// slot and are left alone.

const professionNouns = "teacher doctor engineer student nurse lawyer developer programmer designer driver writer artist scientist pilot farmer dentist accountant architect journalist musician singer painter plumber electrician mechanic waiter baker soldier researcher analyst consultant translator photographer pharmacist"

const countableNouns = professionNouns + " headache toothache stomachache idea problem question person man woman child boy girl guy day week month year place thing way example option solution mistake opportunity book movie film city country village job team tool feature bug issue result choice decision plan project story friend car house phone computer laptop ticket bike dog cat table chair bag key cup bottle picture photo song message letter meeting trip party lesson course test exam answer error difference chance rule step task goal habit hobby dream gift surprise joke challenge suggestion proposal request comment report article page website app product restaurant hotel shop building street road bridge river mountain lake garden tree flower pen pencil umbrella sandwich apple"

const transitiveVerbs = "have has had need needs needed want wants wanted buy buys bought get gets got see sees saw watch watches watched read reads write writes wrote find finds found make makes made take takes took give gives gave send sends sent ask asks asked tell tells told show shows showed"

const describingAdjectives = "good bad great big small nice new old important interesting difficult hard easy simple serious real major minor common different similar useful beautiful wonderful terrible strange special perfect huge long short quick smart kind typical popular famous successful expensive cheap funny lovely amazing excellent awful tough complex complicated clear separate known safe large tiny"

const afterNounPhrase = "for to in at on from with about of that which who when because so but or if as than by today tomorrow yesterday now here there too also again between among into during after before since until without within against through across under over around near behind"

func indefinite(word string) string {
	w := strings.ToLower(word)
	for _, prefix := range []string{"hour", "honest", "honor", "honour", "heir"} {
		if strings.HasPrefix(w, prefix) {
			return "an"
		}
	}
	for _, prefix := range []string{"univers", "unique", "unit", "unif", "use", "usu", "eu", "one", "once", "uti"} {
		if strings.HasPrefix(w, prefix) {
			return "a"
		}
	}
	if w != "" && strings.ContainsRune("aeiou", rune(w[0])) {
		return "an"
	}
	return "a"
}

// phraseEnd is true when the noun phrase stops at k: nothing after it could be
// the head that the article would belong to (“car insurance”, “bug reports”).
func (s *grammarScan) phraseEnd(k int, coordination bool) bool {
	next := s.at(k, 1).word
	return s.ends(k) || in(next, afterNounPhrase) || coordination && next == "and"
}

func (s *grammarScan) superlativeAt(j int) int {
	w := s.at(j, 0).word
	if w == "" || !s.lower(j) {
		return 0
	}
	if in(w, "most least") {
		a := s.at(j, 1).word
		if s.lex.words[a]&adjective != 0 && s.lower(j+1) && !in(a, "likely probably certainly welcome people of") {
			return 2
		}
		return 0
	}
	if in(w, "best worst") || s.lex.words[w]&superlative != 0 && strings.HasSuffix(w, "est") && len(w) > 4 {
		return 1
	}
	return 0
}

func (s *grammarScan) missingArticle(i int) {
	t, prev := s.tokens[i], s.at(i, -1).word
	singularBe := in(t.word, "am is was it's that's he's she's there's i'm") || in(t.word, "are were") && prev == "you" || t.word == "be" && (modal(prev) || prev == "to")
	// “She is teacher.” “It is good idea.” “She is very nice person.”
	if singularBe && (in(t.word, "it's that's he's she's there's i'm be") || in(prev, "it this that he she there which who i you")) {
		j := i + 1
		if s.at(i, 1).word == "not" {
			j++
		}
		first := j
		if in(s.at(i, j-i).word, "very really quite pretty rather extremely") {
			j++
		}
		described := in(s.at(i, j-i).word, describingAdjectives) && s.lower(j)
		if described {
			j++
		}
		noun := s.at(i, j-i).word
		// “My sister is nurse and she likes it”: a new clause, not a second role.
		role := j == i+1 && in(noun, professionNouns) && (s.phraseEnd(j, false) || s.at(i, j-i+1).word == "and" && pronoun(s.at(i, j-i+2).word))
		if s.lower(j) && (role || described && in(noun, countableNouns) && s.phraseEnd(j, true)) {
			s.emit("MissingArticle", "A singular countable noun needs “a”, “an”, “the” or another determiner.", first, first, indefinite(s.tokens[first].word)+" "+s.tokens[first].actual)
		}
	}
	// “My sister is nurse.” “She works as teacher.”
	relative := in(t.word, "is was") && s.lex.words[prev]&singularNoun != 0 && in(s.at(i, -2).word, "my your his her our their")
	job := t.word == "as" && in(prev, "work works worked working")
	if (relative || job) && in(s.at(i, 1).word, professionNouns) && s.lower(i+1) && (s.phraseEnd(i+1, false) || s.at(i, 2).word == "and" && pronoun(s.at(i, 3).word)) {
		s.emit("MissingArticle", "A singular countable noun needs “a”, “an”, “the” or another determiner.", i+1, i+1, indefinite(s.tokens[i+1].word)+" "+s.tokens[i+1].actual)
	}
	// “We live in small village.” Without an adjective a bare noun after a
	// preposition is too often an idiom (“in person”, “for example”), and
	// without a subject it may be a caption (“Trip to small village”).
	if in(t.word, "in at with for near from to on into") && in(s.at(i, 1).word, describingAdjectives) && s.lower(i+1) &&
		in(s.at(i, 2).word, countableNouns) && s.lower(i+2) && s.phraseEnd(i+2, true) && s.earlierWord(i, "i you he she we they it") {
		s.emit("MissingArticle", "A singular countable noun needs “a”, “an”, “the” or another determiner.", i+1, i+1, indefinite(s.tokens[i+1].word)+" "+s.tokens[i+1].actual)
	}
	// “I have question.” “We have big problem.” “I bought car last year.”
	if in(t.word, transitiveVerbs) && in(prev, "i we you they he she don't doesn't didn't to") {
		j := i + 1
		// “He gave me book.”
		if in(s.at(i, 1).word, "me him her us them you") && in(t.word, "give gives gave send sends sent tell tells told show shows showed ask asks asked buy buys bought get gets got") {
			j++
		}
		first := j
		described := in(s.at(i, j-i).word, describingAdjectives) && s.lower(j)
		if described {
			j++
		}
		noun := s.at(i, j-i).word
		after := s.at(i, j-i+1).word
		dated := s.pastMarker(j+1) > 0 || in(after, "last every this next")
		// “take place”, “take issue with” and “make way” are fixed expressions.
		idiom := in(t.word, "take takes took") && in(noun, "place issue step") || in(t.word, "make makes made find finds found") && in(noun, "way")
		if in(noun, countableNouns) && !idiom && s.lower(j) && s.lower(first) && (s.phraseEnd(j, described) || dated) {
			article := indefinite(s.tokens[first].word)
			if in(s.tokens[first].word, definiteAdjectives) {
				article = "the"
			}
			s.emit("MissingArticle", "A singular countable noun needs “a”, “an”, “the” or another determiner.", first, first, article+" "+s.tokens[first].actual)
		}
	}
	// “one of best movies”
	if t.word == "of" && in(prev, "one some many each all none several two three few any") {
		if n := s.superlativeAt(i + 1); n > 0 && s.lex.words[s.at(i, n+1).word]&noun != 0 && s.lower(i+n+1) {
			s.emit("MissingArticle", "A superlative needs “the”.", i+1, i+1, "the "+s.tokens[i+1].actual)
		}
	}
	// “She is best student in the class.” “It is most important thing.”
	if n := s.superlativeAt(i); n > 0 && (in(prev, "is was are were it's that's he's she's they're we're you're")) {
		word := s.at(i, n).word
		labels := s.lex.words[word]
		head := labels&noun != 0 && labels&(gerund|participle|past) == 0 && s.lower(i+n) && !in(word, "practice friends friend man case bet interest efforts wishes regards "+invariantVerbs)
		if head && (s.phraseEnd(i+n, true) || pronoun(s.at(i, n+1).word)) {
			s.emit("MissingArticle", "A superlative needs “the”.", i, i, "the "+t.actual)
		}
	}
	// “We use same method.” “The result is same as before.”
	if t.word == "same" && s.lower(i) && !s.followedByHyphen(i) && !in(s.at(i, 1).word, "vein vain") {
		next := s.at(i, 1).word
		governed := in(prev, "at in on with of for from by to use uses used using have has had do does did get got take took make made share shares shared follow follows followed apply applies applied")
		predicate := in(prev, "is are was were be") && (s.ends(i) || next == "as")
		if governed && s.lex.words[next]&(noun|adjective) != 0 && s.lower(i+1) || predicate || in(prev, "is are was were") && s.lex.words[next]&noun != 0 && s.phraseEnd(i+1, true) {
			s.emit("MissingArticle", "“Same” takes “the”.", i, i, "the same")
		}
	}
	// “He lives in USA.”
	if in(t.word, "in to from") {
		name := 0
		switch next := s.at(i, 1); {
		case in(next.actual, "USA UK"):
			name = 1
		case next.actual == "United" && in(s.at(i, 2).actual, "States Kingdom") || next.actual == "Czech" && s.at(i, 2).actual == "Republic":
			name = 2
		case in(next.actual, "Netherlands Philippines"):
			name = 1
		}
		if name > 0 && (s.ends(i+name) || in(s.at(i, name+1).word, "and or but for since when because last this next every in on at")) {
			s.emit("MissingArticle", "This country name takes “the”.", i, i+name, t.actual+" the "+s.text(i+1, i+name))
		}
	}
}

const adjectiveMassNouns = "advice information equipment furniture luggage baggage homework software news fun weather progress research feedback traffic luck evidence health scenery machinery"

// “That is a good news.” “I have a feedback for you.” An uncountable noun
// takes no “a”; before another noun it is a modifier (“a news story”).
func (s *grammarScan) articleWithMassNoun(i int) {
	t := s.tokens[i]
	if !in(t.word, "a an") || !s.lower(i) && !s.initial(i) {
		return
	}
	head := i + 1
	described := false
	if w := s.at(i, 1).word; s.lex.words[w]&adjective != 0 && !in(w, "little certain bit lot "+adjectiveMassNouns) && in(s.at(i, 2).word, adjectiveMassNouns) {
		head, described = i+2, true
	}
	noun := s.at(i, head-i).word
	if !s.lower(head) || s.followedByHyphen(head) || !described && !in(noun, "news feedback research evidence progress") {
		return
	}
	next := s.at(head, 1).word
	modifier := s.lex.words[next]&(singularNoun|pluralNoun|gerund) != 0 && !s.finite(head+1) && !in(next, afterNounPhrase)
	if modifier || s.lex.isParticiple(next) && s.lex.words[s.at(head, 2).word]&(singularNoun|pluralNoun) != 0 {
		return
	}
	a, b := s.tokens[i+1], s.tokens[head]
	s.emit("MassNouns", "This noun is uncountable and takes no “a” or “an”.", i, head, string(s.chars[a.from:b.to]))
}

// “I play the football.” “I went to the home.”
func (s *grammarScan) unneededArticle(i int) {
	t, next := s.tokens[i], s.at(i, 1).word
	if in(t.word, "play plays played playing") && next == "the" && in(s.at(i, 2).word, "football soccer basketball tennis golf chess volleyball baseball hockey cricket rugby badminton handball") {
		if (s.phraseEnd(i+2, true) || in(s.at(i, 3).word, "every each all most well badly together sometimes often")) && !s.followedByHyphen(i+2) {
			s.emit("UnneededArticle", "A sport or game takes no article after “play”.", i+1, i+2, s.tokens[i+2].actual)
		}
	}
	// “I go to work by the car.” Beside a car is a place; after a verb of
	// travel it is the means.
	if t.word == "by" && next == "the" && in(s.at(i, 2).word, "car bus train taxi plane bike bicycle boat metro subway tram") && s.ends(i+2) &&
		s.earlierWord(i, "go goes went going come comes came travel travels travelled traveled commute commutes get gets got") {
		s.emit("UnneededArticle", "A means of transport takes no article after “by”.", i+1, i+2, s.tokens[i+2].actual)
	}
	if in(t.word, "go goes went going gone come comes came coming get gets got return returned drive drove walk walked") && next == "to" && s.at(i, 2).word == "the" && s.at(i, 3).word == "home" && s.ends(i+3) {
		s.emit("UnneededArticle", "“Home” takes no “to the” after a verb of movement.", i+1, i+3, s.tokens[i+3].actual)
	}
}

func (s *grammarScan) text(first, last int) string {
	return string(s.chars[s.tokens[first].from:s.tokens[last].to])
}

func subjectText(t token) string {
	if t.word == "i" {
		return "I"
	}
	return t.word
}

// “I don't know what is it.” An indirect question keeps statement order.
func (s *grammarScan) embeddedQuestionOrder(i int) {
	t, prev := s.tokens[i], s.at(i, -1).word
	if !in(t.word, "what where when why how who") || !s.lower(i) {
		return
	}
	governed := in(prev, "know knows knew wonder wonders wondering wondered sure idea understand understands remember asked ask explain explains") ||
		in(prev, "me us him her them you") && in(s.at(i, -2).word, "tell tells told ask asks asked show shows")
	if !governed {
		return
	}
	const message = "An indirect question keeps statement order: the subject comes before the verb."
	aux, subject := s.at(i, 1), s.at(i, 2)
	if pronoun(subject.word) {
		switch {
		case in(aux.word, "is are was were am can could will would should must has have had"):
			s.emit("EmbeddedQuestionOrder", message, i+1, i+2, subjectText(subject)+" "+aux.word)
		case in(aux.word, "do does did"):
			verb := s.at(i, 3).word
			if s.lex.words[verb]&base == 0 || !s.lower(i+3) {
				return
			}
			form := verb
			switch aux.word {
			case "does":
				form = s.lex.singular(verb)
			case "did":
				if form = s.lex.pastForm(verb); form == "" && in(verb, invariantVerbs) {
					form = verb
				}
			}
			if form != "" {
				s.emit("EmbeddedQuestionOrder", message, i+1, i+3, subjectText(subject)+" "+form)
			}
		}
		return
	}
	// “Can you tell me where is the station?”
	last := s.clauseLast(i)
	if in(aux.word, "is are was were") && in(subject.word, "the my your his her our their") && last >= i+3 && last <= i+5 && s.plainStretch(i+3, last+1) && strings.ContainsRune(".!?,", s.closing(i)) {
		s.emit("EmbeddedQuestionOrder", message, i+1, last, s.text(i+2, last)+" "+aux.word)
	}
}

// “I like very much pizza.” “She speaks very well English.” English keeps the
// verb and its object together; a short object goes first.
func (s *grammarScan) adverbBeforeObject(i int) {
	t, degree := s.tokens[i], 0
	switch {
	case in(t.word, "like likes liked love loves loved enjoy enjoys enjoyed want wants wanted need needs needed hate hates hated appreciate appreciates miss misses") &&
		in(s.at(i, 1).word, "very so") && s.at(i, 2).word == "much":
		degree = 2
	case in(t.word, "speak speaks spoke speaking play plays played sing sings sang cook cooks cooked write writes wrote"):
		if in(s.at(i, 1).word, "well fluently") {
			degree = 1
		} else if in(s.at(i, 1).word, "very really quite pretty so") && s.at(i, 2).word == "well" {
			degree = 2
		}
	}
	o := i + 1 + degree
	object := s.at(i, o-i)
	if degree == 0 || object.word == "" || in(object.word, "that what how enough and as in with for on at to of but because when if so about more better less than under over by from") {
		return
	}
	nominal := in(object.word, "the this these those my your his her our their a an") || object.actual != object.word || s.lex.words[object.word]&noun != 0
	last := s.clauseLast(i)
	if !nominal || last-o > 2 || !s.plainStretch(o, last+1) || !strings.ContainsRune(".!?,", s.closing(i)) {
		return
	}
	s.emit("AdverbBeforeObject", "Keep the verb and its object together; put the adverb after the object.", i+1, last, s.text(o, last)+" "+s.text(i+1, i+degree))
}

const gradableAdjectives = "big small large old young tall short long strong weak fast slow good bad rich smart clever warm cold hot cool high low wide deep loud quiet clear easy hard simple safe close near far early late ready mature stable cheap light heavy bright dark thick thin sharp soft tough brave kind nice clean dry important interesting experienced flexible powerful serious careful"

func (s *grammarScan) adverbPlacement(i int) {
	t, prev, next := s.tokens[i], s.at(i, -1), s.at(i, 1)
	// “The room is enough big.”
	if t.word == "enough" && s.lower(i) && (copular(prev.word) || prev.word == "not" && copular(s.at(i, -2).word)) {
		gradable := in(next.word, gradableAdjectives)
		if gradable && s.lower(i+1) && (s.ends(i+1) || in(s.at(i, 2).word, "to for")) {
			s.emit("EnoughOrder", "“Enough” follows the adjective it measures.", i, i+1, next.actual+" enough")
		}
	}
	const message = "An adverb of frequency goes before the main verb."
	// “Always I wake up early.”
	if t.actual == "Always" && s.initial(i) && pronoun(next.word) && s.at(i, 2).word != "" && (s.finite(i+2) || s.lex.words[s.at(i, 2).word]&base != 0) {
		s.emit("FrequencyAdverbOrder", message, i, i+1, subjectText(next)+" always")
	}
	// “I”, “he”, “she”, “we” and “they” are subjects wherever they stand.
	subject := s.at(i, -2).word
	if !in(t.word, "always never also") || !s.lower(i) || !pronoun(subject) || !s.subjectPosition(i-2) && in(subject, "you it") || !s.lower(i-1) {
		return
	}
	determiner := in(next.word, "the a an my your his her our their this that these those any some no")
	// “I have also a dog.”
	if in(prev.word, "have has had") {
		if determiner || in(next.word, "two three some no many") {
			s.emit("FrequencyAdverbOrder", "This adverb goes before the main verb.", i-1, i, t.actual+" "+prev.actual)
		}
		return
	}
	// “I go always to the gym.” “I eat never meat.”
	labels := s.lex.words[prev.word]
	lexical := (labels&(base|third|past) != 0 || irregularLemmas[prev.word] != "") && !be(prev.word) && !modal(prev.word) && !in(prev.word, "do does did said say says")
	if t.word == "also" || !lexical {
		return
	}
	preposition := in(next.word, "to at in on with for about") && s.at(i, 2).word != "" && (next.word != "to" || s.lex.words[s.at(i, 2).word]&base == 0)
	object := s.lex.words[next.word]&noun != 0 && s.lower(i+1) && s.ends(i+1)
	if determiner || preposition || object {
		s.emit("FrequencyAdverbOrder", message, i-1, i, t.actual+" "+prev.actual)
	}
}

// “What you are doing?” “Where he lives?” “When starts the meeting?” A direct
// question puts an auxiliary before the subject.
func (s *grammarScan) questionWordOrder(i int) {
	t := s.tokens[i]
	if !s.initial(i) || !in(t.word, "what where when why how who") || s.closing(i) != '?' {
		return
	}
	const message = "A direct question puts “do”, “be” or a modal verb before the subject."
	j, last := i+1, s.clauseLast(i)
	if t.word == "how" && in(s.at(i, 1).word, "long much many often old far") || t.word == "what" && s.at(i, 1).word == "time" {
		j++
	}
	subject, verb := s.at(i, j-i), s.at(i, j-i+1)
	labels := s.lex.words[verb.word]
	if !pronoun(subject.word) {
		// The question word is not the subject of these verbs.
		labels = s.lex.words[subject.word]
		third := labels&third != 0 && labels&base == 0 && !in(subject.word, "is has does")
		if s.lower(j) && (j == i+1 && t.word == "what" && subject.word == "means" || in(t.word, "where when why how") && third) &&
			in(verb.word, "the this that my your his her our their it he she") && last-j <= 4 && s.plainStretch(j+1, last+1) {
			if lemma := s.lex.lemma(subject.word); lemma != "" {
				s.emit("QuestionWordOrder", message, j, last, "does "+s.text(j+1, last)+" "+lemma)
			}
		}
		return
	}
	// A final “that” is the object (“How you know that?”), not a new clause.
	end := last + 1
	if s.tokens[last].word == "that" {
		end = last
	}
	if verb.word == "" || !s.lower(j+1) || !s.plainStretch(min(j+2, end), end) {
		return
	}
	who, replacement := subjectText(subject), ""
	auxiliary := in(verb.word, "am is are was were can could will would should must didn't don't doesn't isn't aren't wasn't weren't can't couldn't won't wouldn't shouldn't haven't hasn't hadn't") ||
		in(verb.word, "have has had") && (s.lex.isParticiple(s.at(i, j-i+2).word) || in(s.at(i, j-i+2).word, "been got"))
	switch {
	case auxiliary:
		replacement = verb.word + " " + who
	case modal(verb.word) || in(verb.word, "do does did"):
		return
	case in(subject.word, "he she it") && labels&third != 0:
		if lemma := s.lex.lemma(verb.word); lemma != "" {
			replacement = "does " + who + " " + lemma
		}
	case irregularLemmas[verb.word] != "" && !in(verb.word, "saw found fell"):
		replacement = "did " + who + " " + irregularLemmas[verb.word]
	case !in(subject.word, "he she it") && labels&base != 0 && (labels&adjective == 0 || in(verb.word, commonVerbs+" know think want need like mean have say feel")):
		replacement = "do " + who + " " + verb.word
	}
	if replacement != "" {
		s.emit("QuestionWordOrder", message, j, j+1, replacement)
	}
}

func (s *grammarScan) learnerWordOrder(i int) {
	t, prev, next := s.tokens[i], s.at(i, -1).word, s.at(i, 1)
	// “I very like this film.”
	if t.word == "very" && pronoun(prev) && s.subjectPosition(i-1) && in(next.word, "like likes liked love loves loved want wants wanted enjoy enjoys enjoyed hate hates hated need needs needed appreciate hope hopes agree agrees miss thank") {
		s.emit("VeryWithVerb", "“Very” modifies adjectives and adverbs. With a verb, use “really” or “very much”.", i, i, "really")
	}
	// “I and my friend went to the park.” “Me and my brother play together.”
	if (t.actual == "I" || t.word == "me") && s.initial(i) && next.word == "and" {
		other := s.at(i, 2)
		const message = "Use “I” in a compound subject, and put it last."
		switch {
		case in(other.word, "my our the his her") && s.lex.words[s.at(i, 3).word]&noun != 0 && s.lower(i+3) && s.subjectVerb(i+4):
			s.emit("SubjectPronoun", message, i, i+3, s.text(i+2, i+3)+" and I")
		// “Me and Alex” has its own check, with its exceptions for quoted titles.
		case t.actual == "I" && other.word != "" && other.actual != other.word && !pronoun(other.word) && s.subjectVerb(i+3):
			s.emit("SubjectPronoun", message, i, i+2, other.actual+" and I")
		}
	}
	// “Is important to check the logs.”
	if in(t.word, "is was") && s.initial(i) && t.actual != t.word {
		j := i + 1
		if in(s.at(i, 1).word, "very really quite not also so too") {
			j++
		}
		adjective := in(s.at(i, j-i).word, "important possible necessary difficult easy hard better best good bad impossible clear obvious true likely unlikely essential useful interesting strange sad great nice dangerous forbidden normal common recommended required")
		if adjective && in(s.at(i, j-i+1).word, "to that for") && s.sentenceMark(i) != '?' {
			s.emit("MissingSubjectIt", "An English sentence needs a subject: use “it” here.", i, i, "it "+t.word)
		}
	}
	// “I think is a good idea.”
	if in(t.word, "is was") && in(prev, "think thinks thought believe guess hope suppose say says said") && pronoun(s.at(i, -2).word) && s.subjectPosition(i-2) && s.at(i, -3).word != "what" && next.word != "" {
		s.emit("MissingSubjectIt", "An English clause needs a subject: use “it” here.", i, i, "it "+t.word)
	}
	// “It is too much expensive.”
	if t.word == "too" && next.word == "much" && in(s.at(i, 2).word, gradableAdjectives+" expensive difficult complicated tired busy late") && s.lower(i+2) && (s.ends(i+2) || in(s.at(i, 3).word, "to for")) {
		s.emit("TooMuchAdjective", "Before an adjective use “too” alone, or “much too”.", i, i+1, "too")
	}
	// “I not understand.” “She not like coffee.” “I no have money.”
	if pronoun(t.word) && in(next.word, "not no") && (s.initial(i) || in(prev, "because but and so when if")) {
		verb := s.at(i, 2).word
		labels := s.lex.words[verb]
		reviewed := in(verb, "have know like want understand need speak think see go work eat drink believe remember care agree")
		if s.lower(i+2) && (reviewed || next.word == "not" && labels&base != 0 && labels&(adjective|adverb|participle|gerund|noun) == 0 && verb != "be") {
			do := "do not"
			if in(t.word, "he she it") {
				do = "does not"
			}
			s.emit("NegationWithoutDo", "A negative statement needs “do” or “does” before “not”.", i+1, i+1, do)
		}
	}
	// “I came here for to learn English.”
	if t.word == "for" && next.word == "to" && s.lex.words[s.at(i, 2).word]&base != 0 && s.lower(i+2) && !in(s.at(i, 2).word, "be begin") &&
		!in(prev, "looking waiting asked asking hoping searching paid called longed prepared wished looked waited hoped for") {
		s.emit("ForToInfinitive", "Use “to” alone to state a purpose.", i, i+1, "to")
	}
	// “It is the same like before.”
	if t.word == "like" && prev == "same" && next.word != "" && !s.followedByHyphen(i) {
		s.emit("SameAs", "Use “as” after “the same”.", i, i, "as")
	}
	// “Others people think differently.”
	if t.word == "others" && (s.initial(i) || in(prev, "the many some few several these those two three and of in with for to by from all")) && s.lower(i+1) {
		labels := s.lex.words[next.word]
		apostrophe := t.to < len(s.chars) && strings.ContainsRune("'’", s.chars[t.to])
		verbAfter := s.finite(i+2) || s.lex.words[s.at(i, 2).word]&base != 0
		if !apostrophe && labels&pluralNoun != 0 && labels&singularNoun == 0 && (labels&third == 0 || verbAfter) {
			s.emit("OthersBeforeNoun", "Before a noun, use “other”; “others” stands alone.", i, i, "other")
		}
	}
}

// sentenceMark is the first sentence-ending mark after token i.
func (s *grammarScan) sentenceMark(i int) rune {
	for _, c := range s.chars[s.tokens[i].to:] {
		if strings.ContainsRune(".!?", c) {
			return c
		}
	}
	return 0
}
