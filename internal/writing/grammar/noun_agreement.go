package grammar

// A determiner and a common-noun head establish number even across one
// bounded prepositional modifier. Coordinations, relatives, collectives and
// counterfactual singular “were” remain outside this rule.
// A possessive is a modifier or an elliptical phrase (“my brother's are
// older”), never the head noun that the verb agrees with.
func possessive(word string) bool { return len(word) > 2 && word[len(word)-2:] == "'s" }

func (s *grammarScan) nounSubjectAgreement(i int) {
	if in(s.at(i, -1).word, "and or nor") || !s.subjectPosition(i) || !in(s.tokens[i].word, "the a an this that these those my your his her our their") {
		return
	}
	head := -1
	for offset := 1; offset <= 5; offset++ {
		token := s.at(i, offset)
		labels := s.lex.words[token.word]
		// “The people who came yesterday were helpful”: the head is before
		// the relative clause, not inside it.
		if in(token.word, "who whom whose which that where when") {
			break
		}
		// “That situation must have been…”, “The one he dates is…”: a modal
		// or a pronoun starts the verb phrase or a relative clause.
		if modal(token.word) || pronoun(token.word) {
			break
		}
		if token.word == "" || token.actual != token.word || possessive(token.word) || labels&(noun|adjective|adverb) == 0 || in(token.word, "of in on with and or nor between among for from to at by near under over through about before after without within during against beside beneath behind beyond despite until since than as") {
			break
		}
		if labels&noun != 0 && (in(s.at(i, offset+1).word, "is are was were has have") || in(s.at(i, offset+1).word, "of in on near beside behind under over above below with at by from beneath")) {
			head = i + offset
			break
		}
	}
	verbAt := head + 1
	if head >= 0 && in(s.at(head, 1).word, "of in on near beside behind under over above below with at by from beneath") {
		start := head + 2
		if in(s.at(head, 2).word, "the a an this that these those my your his her our their") {
			start++
		}
		complement := s.nominalHead(start)
		if complement < 0 || s.at(head, complement-head).word == "" {
			return
		}
		verbAt = complement + 1
	}
	if head < 0 || s.at(i, head-i).word == "" || !in(s.at(head, verbAt-head).word, "is are was were has have") {
		return
	}
	w := s.tokens[head].word
	// “The first two are done”: a number as head is plural whatever its label.
	if numberCue(w) != 0 || in(w, "one dozen hundred thousand million") {
		return
	}
	if in(w, "series species means fish sheep deer police staff team family group lot number couple pair majority minority percent cent dollars pounds years miles hours minutes news data media crew class government public people rest half remainder bulk proportion percentage variety range bunch handful host total part council committee management audience company band jury board crowd army navy press youth consortium") || massUnit(w) != "" {
		return
	}
	labels := s.lex.words[w]
	// “The poor/dead/blind” can denote groups. A dictionary noun label does
	// not disambiguate a nominalized adjective from a singular common noun.
	if s.tokens[i].word == "the" && labels&adjective != 0 {
		return
	}
	plural := labels&pluralNoun != 0 && labels&singularNoun == 0
	singular := labels&singularNoun != 0 && labels&pluralNoun == 0
	cue := numberCue(s.tokens[i].word)
	if cue == 1 && plural || cue == 2 && singular {
		return
	}
	verb := s.at(head, verbAt-head).word
	replacement := ""
	if plural {
		switch verb {
		case "is":
			replacement = "are"
		case "was":
			replacement = "were"
		case "has":
			if s.lex.isParticiple(s.at(head, verbAt-head+1).word) {
				replacement = "have"
			}
		}
	} else if singular {
		if verb == "were" && s.initial(i) {
			replacement = "was"
		} else if verb == "are" {
			replacement = "is"
		} else if verb == "have" && s.at(i, -1).word != "that" && s.lex.isParticiple(s.at(head, verbAt-head+1).word) {
			replacement = "has"
		}
	}
	if replacement != "" {
		s.emit("NounSubjectAgreement", "Match the auxiliary verb to this singular or plural noun subject.", verbAt, verbAt, replacement)
	}
}

func (s *grammarScan) massQuantifier(i int) {
	if s.tokens[i].word != "fewer" {
		return
	}
	head := i + 1
	for n := 0; n < 2 && in(s.at(i, head-i).word, "useful available unnecessary fresh clean cold hot spare extra valuable relevant reliable"); n++ {
		head++
	}
	w, next := s.at(i, head-i).word, s.at(i, head-i+1).word
	if massUnit(w) == "" && !in(w, "time money effort water air milk rice sand research evidence traffic software") {
		return
	}
	// In “fewer research papers”, research modifies a countable head.
	if in(next, "and or nor") || s.lex.words[next]&(noun|adjective) != 0 {
		return
	}
	s.emit("MassNouns", "Use “less” for this uncountable amount.", i, i, "less")
}
