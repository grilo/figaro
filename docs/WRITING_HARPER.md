# Curated English grammar checks

## Scope

Proofreading adds 15 reviewed rules from **vale-cli/Harper 0.1.0** (derived from
Harper 2.7) and 214 conservative Figaro grammar checks: 229 rule IDs in total.
The second batch added 28 independent implementations reviewed against native
Harper 2.10.0; the third expands their context and adds five pronoun/question
checks. Policy 5 added 60 phrase, construction, word-boundary, and punctuation
checks. Policy 6 adds 60 contextual usage checks, a separate noun-subject rule,
and broader mass-noun quantifiers. They run in the existing
embedded Go engine. No Harper executable, Wasm module, new runtime, network
service, or additional worker is required. This is a selected grammar expansion,
not full Harper parity or general semantic understanding.

Choose **English US** or **English UK** and enable **Proofreading**. Suggestions
use the existing explanation, Apply, Ignore, and Undo controls. Advisory-only
rules explain the construction without offering a guessed edit. Spanish remains
spelling-only.

## Selected rules

| Rule | Reviewed concern | Apply |
| --- | --- | --- |
| BetterOffWith | better of with → better off with | Yes |
| SimplePastToPastParticiple | have went → have gone | Yes; adapted perfect-tense subset |
| SupposedTo | are suppose to → are supposed to | Yes; requires a preceding form of be |
| TheMy / TheMy2 | my the / the my | Advice only |
| DespiteOf | despite of | Advice only |
| IsBeenAuxSequence | is been → has been | Yes |
| AnAnother / AnotherAn | an another / another an → another | Yes |
| TheAnother | the another → the other / another | Reviewed alternatives |
| SomeOfThe | some the → some of the | Yes |
| EachOthersPossessive | each others → each other's | Yes |
| SomebodyElses | somebody's else → somebody else's | Yes |
| ForTheNthTime | for second time | Advice only |
| WillNonLemma | will goes | Advice only; lowercase modal, preserving the name Will |

The pinned [inventory](writing-harper-inventory.json) accounts for all 547 port
YAML files: selected rules, explicitly deferred candidates, and rules not yet
reviewed. These statuses describe the Vale files; the 154 additional Go
implementations have a separate inventory and do not enable their corresponding
YAML versions. Unreviewed files are not bundled. ProgressiveNeedsBe is deferred
because it incorrectly changes valid phrases such as “I have swimming lessons,”
“running water,” and “working parents.” Other deferred candidates include an
incorrect article replacement, regional wording, and overlaps with spelling or
the new infinitive checks.

SimplePastToPastParticiple is adapted to perfect tenses, accepts curly apostrophes
in *I've*, and omits ambiguous noun forms. This avoids incorrect corrections of
“I am broke,” “I have saw blades,” and “We have rose bushes.” Capitalized
name-like targets are withheld. SupposedTo requires a preceding form of *be*
to preserve “What do you suppose to be true?” WillNonLemma accepts lowercase
modals to preserve “Will goes to school.” The manifest records upstream and
bundled hashes for all three adaptations. Other selected YAML files retain
their upstream bytes.

## Core agreement and infinitive checks

| Check | Example | Conservative boundary |
| --- | --- | --- |
| PronounVerbAgreement | She go → She goes | Sentence-initial pronouns; skip invariant past forms and embedded/compound subjects. A reviewed adverb or preposition is never inflected (“It still works”, “He better go”, “He past the exam”); a word that is usually an adjective or particle (“open”, “back”) or “like” needs a following object (“She clean the house”) |
| IAmAgreement | I are ready → I am ready | Leave “John and I are ready” alone |
| PronounInflectionBe | They is ready → They are ready | Present-tense *be* only |
| InflectedVerbAfterTo | I want to goes → I want to go | Require an explicit infinitive cue; preserve “look forward to seeing” and “used to working” |
| ModalOf | could of finished → could have finished | Require a following participle and a clear modal reading; preserve “could of course finish” |
| MissingTo | I want go → I want to go | Narrow *want* constructions; skip ambiguous noun readings such as “want help” or “need work” |

## Added constructions and homophones

These 28 rule IDs are narrower than their native Harper counterparts. Each has
independent positive and valid-sentence cases; an upstream name does not promise
identical parsing or coverage.

| Check | Reviewed example | Boundary |
| --- | --- | --- |
| DidPast | Did she went? → Did she go? | A nearby verb after did/didn't; ambiguous past/base forms withheld |
| DoubleModal | We will can go | Advice only; regional pairs such as “might could” withheld |
| ModalBeAdjective | You should ready → You should be ready | Reviewed predicates; preserve “could kind of see” |
| OughtToBe | It out to be → It ought to be | Explicit subject and “out to be” |
| LetToDo | let her to help → let her help | Pronoun/indefinite object and base verb; permits nearby only/just/not |
| ThereIsAgreement | There is two problems → There are two problems | Clear number and common noun; skip measures, collectives, invariant nouns, coordinated groups, and singular subjunctive “were” |
| OneOfTheSingular | one of the problem → one of the problems | Skip ambiguous noun compounds such as “car park” and collective readings |
| MassNouns | an advice → a piece of advice | Reviewed advice/information/info/equipment/furniture/luggage/homework/clothing/software; preserve attributive “a clothing shop,” “a software rendered game” and capitalized technical names |
| CriteriaPhenomena | one criteria → one criterion | Explicit singular/plural cues |
| ItsPossessive | wagged it's tail → wagged its tail | Noun phrase in a possessive slot |
| ItsContraction | Its raining → It's raining | Clear subject and reviewed predicate |
| ThereToTheir | I like there plan → I like their plan | Possessive cues; preserve locative “There lies…” and existential modals |
| TheirToThere | Their are two problems → There are two problems | Existential construction or strong place cue |
| TheirToTheyre | Their waiting → They're waiting | Clear subject and predicate |
| TheyreToTheir | I like they're plan → I like their plan | Possessive slot; preserve “They're doctors/leaving/not allowed…” |
| PossessiveYour | You comments may… → Your comments may… | Bare you requires a reviewed non-human noun head; also you're → your in possessive slots; preserve “You programmers/people…” |
| YourPredicateAdjective | Your welcome → You're welcome | Reviewed predicates; preserve “your right to vote” and possessive gerunds |
| ThenThan | better then before → better than before | Explicit comparison; temporal “back than” → “back then”; preserve “was younger then” |
| ToTwoToo | is to expensive → is too expensive | Reviewed to/too contexts; the word “two” is not automatically rewritten |
| NounVerbConfusion | good advise → good advice; I belief → I believe | Advice/advise, breath/breathe, complaint/complain, belief/believe, intent/intend and selected affect/effect phrases; “How much do you weight?” → “…weigh?”; preserve “better advise,” psychological affect, weighting samples and “effect change” |
| WereWhere | Do you know were they went? → …where… | Reviewed place clauses and were predicates |
| Everyday | I do everyday → I do every day | Adverbial cues; every day thing → everyday thing; preserve attributive everyday |
| Discuss | discuss about the plan → discuss the plan | Preserve approximate amounts and “something to discuss about…” |
| AskNoPreposition | ask to him → ask him | Person objects after ask, plus narrow sentence-initial tell cases |
| AllowTo | allows to swim → allows swimming | Preserve passive “is allowed to”; uncertain inflected cases are advisory |
| WorthToDo | worth to try → worth trying | Reviewed regular/irregular gerunds |
| ElsePossessive | someone elses book → someone else's book | Indefinite pronoun and a following noun |
| PluralDecades | in the 1990's → in the 1990s | Four-digit decade in a plural context; preserve possible possessives such as “1990's music” |

## Pronoun and question context

The third batch adds five checks and broadens the existing homophones and
noun/verb pairs. A bare subject supplies agreement in “She belief” → “She
believes”; an auxiliary retains the base verb in “Did you intent” → “Did you
intend.” Possessive ordinals such as “it's 100th cycle,” clear proper-name
predicates such as “I hope its Katie,” and existential perfect/modal forms such
as “their have been delays” and “their should be a warning” are covered.

| Check | Reviewed example | Boundary |
| --- | --- | --- |
| SubjectPronoun | Me and Alex went → Alex and I went | Sentence-initial compound subject, capitalized name, and following verb; preserve object phrases and fragments |
| CompoundSubjectI | My mother and me went → My mother and I went | Possessive noun phrase and following verb; preserve “between my mother and me” |
| HavePronoun | Has we finished? → Have we finished? | Initial question with I/you/we/they and a supported complement |
| DoIAdjective | Do I ready yet? → Am I ready yet? | Reviewed adjective and complement; preserve verbal “Do I ready the equipment?” and “Do I calm the baby?” |
| MultipleSequentialPronouns | I we need to leave | Advice only for selected incompatible pronoun sequences; preserve “tell me they left,” “give me it,” and uppercase IT/US |

Expanded contexts still preserve possessive gerunds (“their planning a party
pleased us” and “your running today surprised us”), noun modifiers (“its Google integration”), psychological *affect*,
the verb *weight*, and dialect-dependent spelling. Capitalization-sensitive technical names such as eBay and iOS are withheld from
compound-subject reordering. Figaro does not expand casual
abbreviations such as *ur/ya/yr*. A reviewed contraction correction replaces
overlapping generic doubled-determiner advice at the same occurrence.

The pinned dictionary provides lexical hints, not a complete syntactic parse.
Figaro verifies regular morphology because the port's dictionary labels some
past forms as base verbs. These rules deliberately miss uncertain constructions,
complex subjects, uncertain proper-name contexts, dialect-dependent noun/verb pairs, and semantic
homophone choices. Domain-specific count nouns may still need Ignore. General
Harper parity is not claimed. The [comparison report](benchmarks/writing-grammar-expansion-2026-09-19.md)
records second-batch gaps and correction differences. The
[context-expansion comparison](benchmarks/writing-grammar-context-2026-09-19.md)
records the third batch against its 49-check baseline.

The subsequent policy-4 correction distinguishes infinitives and passive/perfect
auxiliaries from a later finite predicate. “Their going to be late” again offers
“They're,” while “Their going to be late worried us” remains possessive. The
bounded eight-token guard retains negation/modifiers and does not implement a
full clause parser. The [whole-document review](benchmarks/writing-documents-2026-09-20.md)
records the fix, combined-provider findings, and remaining misses.

## Broad phrase and mechanics coverage

Policy 5 adds 60 checks to the existing 54. Reviewed phrase mappings are adapted
from the pinned Harper 2.10.0 source; their matcher and contextual decisions run
in pure Go. This larger batch groups rules that share bounded matching and
source-safe replacement behavior. It does not enable all native variants.

| Family | Added checks | Reviewed examples |
| --- | --- | --- |
| Complements and comparisons (7) | LookingForwardTo, InterestedIn, SinceDuration, AdjectiveDoubleDegree, LookForwardTo, GetUsedTo, UseToUsedTo | look forward to meet → …meeting; interested on music → …in music; since two days → for two days; more cheaper → cheaper |
| Common expressions (21) | AllIntentsAndPurposes, BareInMind, MootPoint, AMeansToAnEnd, AdNauseam, Albeit, AllOfASudden, AsFollows, AtAllCosts, BatedBreath, BeckAndCall, CaseInPoint, FreeRein, InLieuOf, InOfItself, OnTheSpurOfTheMoment, PeaceOfMind, PerSe, SneakPeekPreview, WhetYourAppetite, Ado | for all intensive purposes → for all intents and purposes; bare in mind → bear in mind; baited breath → bated breath |
| Word choice and prepositions (19) | WaistWaste, TheWhetherWeather, DigestiveTract, ExplanationMark, ExtendOrExtent, GrindToAHalt, InThisThatRegard, InflectionPoint, MakeDoWith, ResponsibilityFor, WreakHavoc, WroteToRote, GetRidOf, StatuteOfLimitations, TrialAndError, ThanksALot, InAnIdealWorld, OutOfSync, BackhandedCompliment | waist of time → waste of time; make due with → make do with; statue of limitations → statute of limitations |
| Word boundaries (7) | Itself, Misunderstood, Misunderstand, Misused, Furthermore, Meanwhile, Therefore | it self → itself; miss understood → misunderstood; further more → furthermore |
| Mechanics (5) | CorrectNumberSuffix, CapitalizePersonalPronouns, CommaFixes, HyphenateNumberDay, DoubleEdgedSword | 21th → 21st; i'm → I'm; hello,world → hello, world; a 3 day trip → a 3-day trip |
| Conditional advice (1) | IfWouldve | If I would have known, I would… receives advice about an unreal past condition; no automatic edit |

Every family has reviewed positive and valid/ambiguous counterexamples.
Complements require supported lexical cues: “look forward to work” can refer to
a noun, and “interested on Monday” is a time adjunct. Duration checks preserve
starting points such as “two days ago.” Comparisons preserve counting phrases
such as “more cheaper chairs.” Weather advice requires an explicit forecast,
weather adjective, or “under the weather” context.

Phrase matching preserves literal readings including “give her a piece of my
mind,” “the responsibility of the manager,” “we miss used books,” “the case and
point are separate objects,” “let it self-regulate,” and rubric explanation
marks. Initial mathematical *i*, identifier-adjacent ordinals, numeric comma
separators, and single-letter coordinates remain unchanged. These are bounded
exceptions, not a general semantic parser. Number-day hyphenation requires a
reviewed noun head; conditional advice requires an initial pronoun clause and
a comma-separated result clause.

The same update corrects “had a strong affect on” and “that decision will effect
everyone,” preserving psychological *affect*, “effect change,” and “effect
everyone's release.” A split-word correction suppresses competing pronoun/verb
agreement only at its own occurrence: “She miss understood” offers
“misunderstood,” while a separate “She go” still receives agreement advice.

The [broad-batch report](benchmarks/writing-grammar-broad-2026-09-20.md) compares
the 54- and 114-check builds against the pinned native reference and replays the
six-document evaluation. The older reports retain their historical counts.

## Contextual usage and noun subjects

Policy 6 adds the following 60 reviewed Harper reference families. The rules
share the existing eager phrase index or bounded pure context scan; they do not
enable every upstream variant or treat the upstream tests as a correctness oracle.

| Family | Added checks | Reviewed examples |
| --- | --- | --- |
| Prepositions and complements (21) | AccuseOf, AspireTo, GoodAt, FascinatedBy, JealousOf, PassionateAbout, TakeCareOf, TakePrideIn, ReasonForDoing, InFavourOfDoing, CureFor, ExceptOf, TakeALookTo, AwareOf, BewareOf, CuriousAbout, InspiredBy, InsteadOf, LaughOfAt, SimilarLike, AwaitFor | accused him for stealing → …of stealing; good in swimming → good at swimming; in favour helping → in favour of helping |
| Common expressions (15) | AsOpposedTo, DueDiligence, EnMasse, EnRoute, ForALongTime, HalfAnHour, InHindsight, InTheSameVein, OneAndTheSame, OnceInAWhile, RulesOfThumb, PointsOfView, PassersBy, StateOfTheArt, OneFellSwoop | as oppose to → as opposed to; for along time → for a long time; several rule of thumbs → several rules of thumb |
| Word choice (12) | PiqueInterest, QuiteQuiet, PrincipleToPrincipalRoleNoun, ToLoseTooLoose, BoarderBorder, SeamToSeem, DoesOrDose, SafeToSave, SaveToSafe, WasAloud, SpinalChord, HopHope | peaked my interest → piqued my interest; principle investigator → principal investigator; safe the file → save the file |
| Word boundaries (7) | Notwithstanding, Henceforth, Whereas, Beforehand, Alongside, EveryTime, OvertimeCompoundNoun | hence forth → henceforth; everytime → every time; their over time pay → their overtime pay |
| Verb and possessive constructions (5) | LetsConfusion, DoMistake, FriendOfMe, HaveAHardTime, HowDoesCompared | Lets go → Let’s go; did a mistake → made a mistake; a friend of me → a friend of mine; how does it compared → …compare |

**NounSubjectAgreement** is an independently authored additional rule. A
bounded determiner/common-noun phrase with an adjacent auxiliary supports
“The spare chairs is” → “…are,” “The chair are” → “…is,” and “My books has
arrived” → “…have arrived.” It withholds prepositional attraction, coordinated,
collective and invariant nouns, nominalized adjectives such as “the poor,” singular counterfactual *were*, and embedded
mandative *have*. It does not parse arbitrary noun subjects or correct every
finite verb. **MassNouns** additionally changes *fewer* to *less* before reviewed
uncountable heads such as time, money, water and information, while preserving
“fewer time slots,” “fewer traffic jams,” and “fewer research papers.”

Context matters: “loose the arrows,” “the laugh of the baby,” “the boarder of
the school,” “a look to it,” “for reasons of logging,” “do diligence,” “before
hand surgery,” and “Over time pay increased” keep their literal readings.
Prepositions require a reviewed complement; location and time adjuncts remain
untouched. Lexical corrections such as *dose/does* suppress generic pronoun
agreement only at that exact occurrence, retaining unrelated agreement advice.

Five initial candidates were replaced during review: FedUpWith, CraveFor,
CommitmentTo, SufficeItToSay and Nonetheless. The batch preserves accepted or
ambiguous usage rather than prescribing those preferences. Dictionaries record
[suffice (it) to say](https://dictionary.cambridge.org/us/dictionary/english/suffice-it-to-say),
[intransitive crave for/after](https://www.collinsdictionary.com/dictionary/english/crave),
and [none the less](https://www.collinsdictionary.com/us/dictionary/english/nonetheless).
The reviewed corpus also protects “fed up of” and “commitment towards.”

The [usage-batch report](benchmarks/writing-grammar-usage-2026-09-20.md) compares
this implementation with the 114-check baseline and native Harper, then replays
the frozen full documents and packaged Linux workflow. Historical reports keep
the counts and limitations measured at their original snapshots.

## Broader contexts and quality follow-up

Policy 7 kept the same 175 rule IDs and broadened 29 existing families:
AccuseOf, AspireTo, AwaitFor, BewareOf, BoarderBorder, CuriousAbout, CureFor,
DoesOrDose, FascinatedBy, FriendOfMe, HaveAHardTime, InHindsight, InTheSameVein,
JealousOf, LaughOfAt, LetsConfusion, MassNouns, OvertimeCompoundNoun,
PassionateAbout, PrincipleToPrincipalRoleNoun, QuiteQuiet, ReasonForDoing,
SafeToSave, SeamToSeem, SimilarLike, SpinalChord, TakeCareOf, TakePrideIn,
and Whereas. The shared corpus adds 86 positive examples and 95 distinct valid
sentences, for 554 positives and 1,000 valid examples overall.

Bounded modifiers and complements now support “the boarder between the two
countries,” “We all seam to agree,” “What dose a business analyst do?” and
“You should definitely safe your changes.” Countability includes software and
info while preserving noun compounds, including “a software rendered game.”
Selected plural possessives, invitations and noun-subject contrasts also gain
coverage. The checks still decline arbitrary dependencies across clauses,
prepositional attraction, uncertain names, and many valid lexical alternatives.

Counterexamples preserve locative “beware in the forest,” “what dose it takes,”
“the laugh of the baby,” vocal music chords, “for the standard reasons of
wanting stability,” “a book on hindsight bias,” and countable heads following
mass-noun modifiers. Some upstream positive tests prescribe uncertain or
incorrect rewrites; they are comparison inputs, not an acceptance target.
The countability and responsibility readings follow the reviewed uses of
[software](https://dictionary.cambridge.org/us/grammar/british-grammar/countability-software)
and [take care of](https://dictionary.cambridge.org/grammar/british-grammar/word-patterns-take-care);
ambiguous caution phrases remain unchanged.

The [quality report](benchmarks/writing-quality-2026-09-20.md) compares the same
409 upstream positive cases before and after this change, includes all negative
controls, and separates those development examples from the fresh documents.

## Document gap corrections

Policy 8 had **177 rule IDs**: 15 Vale-port rules and 162 pure Go checks. It
closed the five errors identified in the later document review:

- NounSubjectAgreement follows the original noun across one bounded
  prepositional modifier: “The box of tools were” → “was,” and “The instruments
  near the bridge has been checked” → “have.” Coordinations, relative clauses,
  collective/invariant heads and singular counterfactual “were” remain excluded.
- SimplePastToPastParticiple permits “saw” → “seen” after perfect auxiliaries,
  with at most two reviewed intervening adverbs and an explicit object
  determiner/pronoun. “Saw blades,” “saw dust,” and the ordinary past “I saw”
  remain unchanged. The adapted YAML hash and source notice are updated.
- The independently authored CountableAmount check recognizes reviewed discrete
  heads in “amount of times/requests/errors.” It preserves measured amounts and
  noun compounds, and includes the article when “an amount” becomes “a number.”
- The independently authored CommaSplice check reviews two substantial clauses
  with explicit subjects and finite predicates. It leaves the author to choose
  a conjunction, semicolon or sentence break. Dependent clauses, parenthetical
  “I think,” short rhetorical lists and serial coordination remain unchanged.

That corpus had 573 positives and 1,041 valid/ambiguous examples. Native
bridge fixtures cover Markdown emphasis, Unicode/CRLF and protected contexts;
Apply/Undo tests cover all three new correction shapes. Comma-splice advice has
rule-specific Ignore and no Apply action. [The gap report](benchmarks/writing-gaps-2026-09-20.md)
replays the reviewed documents; they are now regression material, not holdout gold.

### Common errors from the proofreading review

Policies 9 and 10 had **182 rule IDs**: 15 Vale-port rules and 167 pure Go checks;
policy 10 only narrows PronounVerbAgreement (see the core agreement table). A
later review of ordinary paragraphs and meeting notes found common errors with
no finding. Five independently authored checks and four broadened families
close them. Each requires a reviewed cue on both sides of the word.

| Check | Reviewed example | Boundary | Apply |
| --- | --- | --- | --- |
| WeatherWhether | decide weather to keep → whether | A choosing/knowing verb before it and “to” + verb, “or not,” or a pronoun or noun subject with a verb; preserve “the weather,” “weather reports” and “consider weather to be a risk” | Yes |
| CompoundObjectMe | to Ana and I on Friday → Ana and me | A name, object pronoun or short noun phrase after a preposition or reviewed verb, followed by a boundary or time/place adjunct; any “between … and I”; preserve “Ana and I will,” “to Ana and I will call,” and “taller than Ana and I” | Yes |
| LessFewer | less queries hit → fewer queries | An adjacent plural count noun; preserve mass nouns, measures such as “less money/years,” “less expensive options,” “the less people know,” “less sales tax,” “more or less,” “watcher-less” and “the price less fees” | Yes |
| TimePossessive | last years prices → last year's prices | Undetermined last/next/this before years/weeks/months/nights/quarters and a noun; preserve “the last years of his life,” “last years saw,” and the verb in “batteries last years longer” | Yes |
| CouldCareLess | I could care less | A pronoun subject; comparisons with “than” abstain. The informal idiom is common, so the explanation names “couldn't care less” without an edit | Advice only |

Broadened families use the same rule IDs:

- ItsContraction accepts “Its not clear who…,” “Its obvious that…” and “Its
  worth noting…” while preserving “its clear glass,” “its not-for-profit status”
  and “its worth increased.”
- TheirToThere corrects the existential “their is/are” in a clause after a
  comma, as in a list item “…almost done, their is one table left.” Earlier the
  same clause was reviewed only at a sentence start or after a reporting verb.
- NounVerbConfusion changes finite *effects/effected/effect* to *affects/affected/affect*
  between a bounded subject and a person or performance object. It preserves
  “the effects of,” “an effect on,” “effect a change,” “the bank effects the
  transfer,” and noun compounds with a relative clause such as “the sound
  effects everyone loved.”
- CommaSplice recognizes regular past verbs the dictionary labels only as base
  forms when an adverb or object follows: “The deploy failed twice, it was
  caused…”. A bare participle before the comma may begin an absolute phrase
  (“The final report submitted, we…”) and still abstains.

The corpus now has **606 positives and 1,109 valid/ambiguous examples**. Bridge
probes cover the list-item existential, an object pronoun across emphasis, a
curly-apostrophe possessive, a masked-code block and advisory Ignore. Replaying
the reviewed manifests adds only the intended findings; the rules found no new
matches in the repository's Markdown or about 1,000 dependency READMEs.

### Everyday errors from the lens review

Policy 11 had 199 rule IDs: 15 Vale-port rules and 184 pure Go checks. A
review that seeded 175 common native-speaker and learner errors into fresh notes
found 81 with no finding. Seventeen independently authored checks and fourteen
widened families close most of them; each requires a reviewed cue on both
sides of the word and abstains without it.

| Check | Reviewed example | Boundary | Apply |
| --- | --- | --- | --- |
| WhoseWhos | Who's book is this? → Whose; Whose going to fix this? → Who's | “who's” + a plain noun + a verb; “whose” + going to/coming/been/got, or a sentence-opening “whose the/a”. Preserve “who's there/next/been”, “whose book”, “the author whose book won” | Yes |
| BareParticiple | I seen that movie → saw; We done it → did; I been working → have been | A pronoun opening its clause; preserve “Have you and I seen this?”, “were seen by”, “have done” | Yes |
| ReasonIsBecause | The reason is because we ran out → that | “reason (why) is/was because”; before “of” it is advice only. Preserve “That is because…”, “We stopped because…” | Yes, except before “of” |
| PluralApostrophe | The report's are due → reports | A plain determiner, a lowercase possessive with a regular plural, then “are/were”. Preserve “Ana's are newer”, “my brother's are older”, “the report's summary is” | Yes |
| PastPassed | He past the exam → passed; walked passed the shop → past; the deadline has past → passed | A subject pronoun before “past” + an object; has/have/had + “past” at a boundary or before an adverb; a motion verb before “passed” + an object. Preserve “walked past the shop”, “has past experience”, “half past three”, “the bill passed the committee” | Yes |
| WhomWho | Whom is coming to dinner? → Who | Sentence-opening “whom” + be + “-ing”, or + a reviewed third-person verb. Preserve “Whom did you invite?”, “Whom is this for?” | Yes |
| ModalVerbForm | He should has finished → have; He can sings → sing; She must to go → go | A subject pronoun before the modal. “will/shall” stay with the port's advisory rule. Preserve “His will has been read”, “You can to some extent rely on it” | Yes |
| BeAgree | I am agree with you → agree; She is agree → agrees | A form of “be” directly before “agree/disagree”. Preserve “We are agreed on the price”, “I am in agreement” | Yes |
| DependOn | It depends of the weather → on | “depend/depends/depended/depending of”. Preserve “It depends, of course, on…” | Yes |
| InterestingInterested | I am interesting in this job → interested | A personal subject with “be”, optionally one adverb, then “interesting in”. Preserve “This is interesting in many ways”, “It is interesting in that…” | Yes |
| ExplainTo | He explained me the problem → to me; She said me that → to me | explain/say + me/us/him/them + a reviewed continuation. Preserve “explained the problem to me”, “told me that” | Yes |
| BorrowLend | Can you borrow me a pen? → lend | borrow + me/us/him/them + a determiner or amount. Preserve “Can I borrow a pen?”, “She borrowed my pen” | Yes |
| ThankGod | Thanks God it is Friday → Thank | Sentence-opening “Thanks God”. Preserve “Thanks, God bless you” | Yes |
| AWomen | A women called this morning → woman | a/another/one/this/that/each/every + “women” before a verb, a boundary or “who/with/from”. Preserve “Two women called”, “This women's group”, “a women in tech meetup” | Yes |
| BearWith | Please bare with me → bear | “bare with” + me/us/him/her/them. Preserve “bare feet”, “bare with no pictures” | Yes |
| MoreComparative | is more easy to use → easier | A linking verb or degree word before “more” + a reviewed “-er” adjective, then “than/to/and/or/but/for” or a boundary. Preserve “more small businesses”, “more hard work ahead”, “more efficient” | Yes |
| EveryPlural | Every students must sign → student | every/each + a plural-only noun before a verb, a boundary or a preposition. Preserve “every two weeks”, “every few days”, “every means”, “each of the students” | Yes |

Widened families use the same rule IDs:

- ToLoseTooLoose: “not to loose your keys”, “Did you loose your phone?”,
  “Loosing the data” (a verb governor before, something one can be deprived of
  after); “too loose”, “loose ends” and “a loose cable” stay.
- NounVerbConfusion: “had a strange affect on him”, “the affects of the storm”,
  “the new policy will effect everyone”, “will not effect our plans”; “showed a
  strong affect on his face” and “will effect the transfer” stay.
- PossessiveYour and YourPredicateAdjective: “Is this you're coat?”, “Thanks
  for you help”, “I hope your well”; “I hope your well is not dry” stays.
- PronounVerbAgreement and PronounInflectionBe: “He don't like” → “doesn't”,
  “We was late” → “were”, for a pronoun in subject position.
- NounSubjectAgreement: “People is” → “are” and “The news are” → “is” at the
  start of a clause; “Each of the students have” → “has” and “One of the servers
  are” → “is”. “The number of people is growing” and “One of the reasons people
  are leaving is pay” stay. A possessive is never the head noun, so “My
  brother's are older” is no longer changed to “is”.
- SubjectPronoun: “Me and him went” → “He and I”, “Her and I went” → “She and I”.
- ThenThan: “better then nothing”, “rather go then stay”, “other then that”;
  “the other then left” stays.
- ToTwoToo: “This is to much”; “It matters to many people” stays.
- WereWhere: “I know were you live”, “We where planning to leave”; “show you
  where planning starts” stays.
- LessFewer: “less people”. MissingTo: “I want buy a car”. UseToUsedTo: “I use
  to work there”; “the tool I use to work faster” and “Did you use to live
  here?” stay.

On the seeded notes, findings rose from 42 to 63 of 65 common errors, from 12
to 23 of 40 learner errors, and from 40 to 81 of 97 further probes, with no
finding from these checks on 74 correct look-alike sentences or on about
147,000 words of the repository's own documentation. The shared corpus then had
666 positives and 1,201 valid/ambiguous examples. Word order, tense choice and
missing articles were out of scope until policy 12, below.

### Tense, articles and word order

Policy 12 had **228 rule IDs**: 15 Vale-port rules and 213 pure Go checks. It
adds 29 independently authored checks for errors that writers carry over from
other languages. None can be decided from one word, so each needs a marker that
leaves a single reading and abstains without it. A line with no subject (“Call
doctor”, “Fix bug in parser”) is a note and is never reviewed for articles.

| Check | Reviewed example | Marker and boundary | Apply |
| --- | --- | --- | --- |
| PastTimeTense | Yesterday I go → went; We meet the client last week → met | A finished time opening the sentence, or closing a clause with no other verb. Preserve “Yesterday I read it”, “I think he left yesterday”, “the notes you took yesterday”, “the photos from yesterday” | Yes |
| PerfectWithPastTime | I have seen him yesterday → saw; I've bought it last month → I bought | A pronoun + have/has + participle, then a finished time. Preserve “since yesterday”, “should have called yesterday”, “the bug reported yesterday” | Yes |
| SincePresentTense | I live here since 2010 → have lived; He is sick since Monday → has been; I know him for ten years now → have known | Present tense, then “since” + a starting point or “for … now” closing the clause. Preserve “since it pays well”, “It is a long time since Monday” | Yes |
| FutureInTimeClause | When I will arrive, I will call → arrive; until I will finish → finish | until/as soon as anywhere; when/after/once/if opening a sentence, or “when” after “will” with no verb of asking or knowing. Preserve “I don't know when he will arrive”, “If you will excuse me”, “If it will help” | Yes |
| ConditionalWould | If I would have time, I would help → had | Sentence-opening “if” + I/we/he/she/they/it + “would” + verb. Preserve “If you would sign here”, “If he would only listen” | Yes |
| StativeProgressive | I am knowing the answer → know | be + knowing/belonging/consisting/seeming/preferring. “Wanting” and “needing” are common informal usage and stay | Yes |
| BeBaseVerb | I am go to school | A personal subject + be + a reviewed base verb + its complement. Two readings (“go”, “am going”), so advice only | No |
| BornPast | I am born in 1990 → was | A personal subject + am/is/are + “born” + in/on/at | Yes |
| GerundAfterVerb | I enjoy to read → reading; We recommend to update → updating | enjoy/avoid/suggest/finish/recommend/consider + “to” + verb. Preserve the passive “It is recommended to use” | Yes |
| AgeHave | I have 25 years old → am | have + a number + “years old”. Preserve “25 years of experience” | Yes |
| MakeToDo | He made me to laugh → laugh | make + a person + “to” + verb. Preserve “made it to work”, “made them to order” | Yes |
| TellSay | He told that he was tired → said | tell + “that” + a subject, not passive. Preserve “was told that”, “told that joke” | Yes |
| WantThat | I want that you help me → you to help | want + “that” + a person + verb. Preserve “I want that one” | Yes |
| ThereHave | There have many people → are | Sentence-opening “there have/has” + an amount. Preserve “There have been”, “There has to be” | Yes |
| MissingArticle | She is teacher → a teacher; It is good idea → a good; one of best movies → the best; We use same method → the same; in morning → in the morning; in USA → in the USA | A subject and verb before a bare noun from a reviewed countable list, and the end of the phrase after it; a superlative; “same”; reviewed fixed expressions. Preserve “She is president of…”, “It is good news”, “I need car insurance”, “best known for”, “Same as before”, “in morning sunlight” | Yes |
| UnneededArticle | I play the football → football; went to the home → home; go by the car → car | play + “the” + a sport; a verb of movement + “to the home” or “by the” + a vehicle. Preserve “the football manager game”, “the home of my uncle”, “waited by the car” | Yes |
| EmbeddedQuestionOrder | I don't know what is it → it is; tell me where is the station → the station is; I wonder what does he want → he wants | A verb of knowing or asking directly before the question word. Preserve “Do you know what is wrong?”, “I know who is coming” | Yes |
| QuestionWordOrder | What you are doing? → are you; Where he lives? → does he live; What means this word? → does this word mean | A sentence-opening question word, a question mark and one clause. Preserve “What you are doing is wrong, isn't it?”, “What makes this work?” | Yes |
| AdverbBeforeObject | I like very much pizza → pizza very much; She speaks very well English → English very well | A reviewed verb, a degree adverb, then a short object that closes the clause. Preserve “I would very much like”, “speaks very well of” | Yes |
| EnoughOrder | is enough big → big enough | A linking verb + “enough” + a reviewed adjective. Preserve “enough big rooms” | Yes |
| TooMuchAdjective | too much expensive → too | “too much” + a reviewed adjective closing the phrase. Preserve “too much hard work” | Yes |
| FrequencyAdverbOrder | Always I wake up → I always; I go always to the gym → always go; I have also a dog → also have | Sentence-opening “Always” + subject; a subject + verb + always/never + object. Preserve “Always check the logs”, “vowed never to return” | Yes |
| VeryWithVerb | I very like this film → really | A subject + “very” + a reviewed verb. Preserve “very much like” | Yes |
| MissingSubjectIt | Is important to check → It is; I think is a good idea → it is | Sentence-opening Is/Was + a reviewed adjective + to/that/for, not a question; think/say + “is”. Preserve “Is important work being ignored?” | Yes |
| NegationWithoutDo | I not understand → do not; I no have money → do not | A clause-opening subject + not/no + a base verb. Preserve “I no longer”, “We not only”, “insisted that he not go” | Yes |
| ForToInfinitive | came here for to learn → to | “for to” + verb. Preserve “what I was looking for to finish” | Yes |
| SameAs | the same like before → as | “same like”. Preserve “the same, like twins” | Yes |
| OthersBeforeNoun | Others people think → Other | “others” + a plural noun. Preserve “Others think”, “to others means little” | Yes |
| MissingBe | She very happy → She is very; He a doctor → He is a; She going to school → She is going | Tagger. A sentence-opening subject, a predicate, and no word in the sentence that could be its verb. Preserve “You coming?”, “Me too”, “He in turn rejected it” | Yes |

### Tagger checks and policy 12 corrections

Three checks use a part-of-speech tagger, the perceptron model that the
embedded Vale engine already loads; the pure package sees it as a function and
abstains without it. A tagger trained on edited prose mislabels some words in a
sentence that contains an error (“We ready” is labelled as a verb), so each
check also requires the dictionary to allow the reading the tagger chose.

- MissingBe, in the table above.
- MissingArticle after any verb with a subject: “Can you open window?” → “the
  window”, “She is wearing jacket” → “a jacket”. The noun list holds everyday
  things only; words that technical writing uses bare as names (“we use map”,
  “return error”) stay with the short verb list of the marker check.
- NounSubjectAgreement and PastTimeTense for a noun subject that opens the
  sentence: “My brother go to school” → “goes”, “The students goes home” → “go”,
  “Yesterday my brother go” → “went”. What follows the verb must be its object,
  so “The team lead approves” and “The report cover page” stay, as do
  collectives (“The staff work”).

Widened families use the same rule IDs: DidPast (“Does she likes” → “like”,
“didn't saw the email” → “see”), MassNouns (“a good news” → “good news”, “a
research” → “research”; “a news story” and “a little luck” stay),
SubjectPronoun (“I and my friend” → “My friend and I”), ModalVerbForm (“can't
to come”) and BeAgree (“am not agree” → “do not agree”).

Policy 12 also corrects three sources of wrong advice. The dictionary labels
129 regular plurals as singular (“definitions”, “findings”, “attachments”), so
“His definitions are clear” was changed to “is”; a noun ending in “s” whose
stem is a singular noun is now read as plural. NounSubjectAgreement no longer
takes a number (“The first two are done”) or a word inside a relative clause
(“The people who came yesterday were helpful”) as the head noun. MassNouns
leaves “both information and advice” and “software-rendered” alone.

Measured on the pure checks with 338 seeded learner sentences, findings rose
from 26 to 301; these sets guided the rules. On a further 58 sentences written
afterwards, findings rose from 11 to 32 before any adjustment. The checks
produced no finding on 483 correct look-alike sentences, and none that was a
false alarm on about 560,000 words of repository documentation and dependency
READMEs. With the tagger and the new checks, the pure pass over a 62,000-word
text went from 0.21 s to 0.29 s; the word-list lookup every check uses no longer
allocates, which recovered about a third of the added time. The shared corpus
then had 801 positives and 1,367 valid/ambiguous examples.

Still out of scope: tense that only the meaning decides (“He said he will
come”), articles for nouns outside the reviewed lists or without a subject and
verb (“Where does shop open?”, “Close door, please”), generic “the” (“The life
is beautiful”), and free word order (“Tomorrow will come my brother”). At
policy 12 a paragraph that contained inline code or another masked span was
withheld from these checks as a whole; [policy 13](#masked-text-and-policy-13-corrections)
narrows that to the clause.

### Article choice and policy 13 nouns

Policy 13 has **229 rule IDs**: 15 Vale-port rules and 214 pure Go checks, one
of them [new](#masked-text-and-policy-13-corrections). A finding can now carry ordered alternatives
after its default replacement, and MissingArticle uses them where the sentence
leaves both articles right; each reaches the writer as its own Apply action.

| Context | Offered |
| --- | --- |
| Superlative, “same”, ordinal after “be” (“It is first time we met”), definite adjective (“current”, “next”), a thing there is one of here (“open window”, “went to station”), country name | “the” alone |
| Profession or described noun after “be” (“She is teacher”, “It is good idea”), “there is” or “is there” (“There was accident”) | “a/an” alone |
| Anything else (“I bought car last year”, “They live in cottage by the lake”) | “a/an”, then “the” |

The reviewed countable nouns grow from 222 to 570, and those that may follow
any verb (the tagger check) from 152 to 511. The added nouns are the
dictionary's singular nouns that have a plural and appear in the Dale–Chall
list of familiar words, plus common learner vocabulary, reviewed word by word.
The dictionary cannot tell countable from mass, so the review left out mass and
dual nouns (“coffee”, “paper”, “time”), nouns used bare in idioms (“bed”,
“school”, “home”, meals, “took flight”, “keeps house”, “plays piano”), titles,
body parts and names that technical prose uses bare (“map”, “file”, “key”).
The lists are lexicon labels set once, so the lookup costs no more.

The slots widen too: a short noun subject (“My cousin bought motorcycle”, “Her
brother is very good dancer”; after “the” only a person), “there is” and “is
there”, a verb whose preposition takes a place (“looking for apartment”,
“stayed at hotel”, “went to concert”; not “at home”, “in person”, “by car”), a
clause without “that” (“umbrella I could borrow”), a second noun with its own
determiner (“sister and two brothers”; “pen and paper” stays), a comparative
(“bigger tent”) and a contraction subject (“I'm writing essay”).

Measured on the pure checks with sentences written for this change: on 30
learner sentences that guided it, findings rose from 12 to 26; on 30 held out
until the end, from 12 to 18. Neither set's 30 correct look-alikes, nor 130
further idiom and technical look-alikes, produced a finding. On about 545,000
words of repository documentation, dependency READMEs and licence texts the
rule's 8 findings are unchanged: 4 quote deliberate errors and 4 are real (“keeps
using same tree”). The pure pass over a 62,000-word text took the same time
before and after. With these the shared corpus had 814 positives and 1,392
valid/ambiguous examples.

Still missed: nouns left out as mass or idiomatic (“sent me email”, “building
new school”), adjectives outside the reviewed list (“honest man”), compounds
(“open bank account”) and a noun before “and” and a verb (“opened door and
walked in”).

### Masked text and policy 13 corrections

**Eligibility by clause.** The projection hides two kinds of text. Inline
code, mathematics, raw HTML and images become one U+FFFC character; the pure
checks end a clause there, as they do at punctuation, and never read across
it. Quotations, technical tokens (paths, URLs, camelCase names, flags), wiki
link targets and footnote references become spaces, which the pure checks
cannot tell from ordinary spacing. `createWritingGrammarContext` therefore
walks outward from a finding to the nearest punctuation mark or U+FFFC on
each side and withholds the finding only when that clause, or the finding
itself, holds hidden text or a hard line break. Up to policy 12 one masked
span withheld every contextual finding in its paragraph.

| Source | Result |
| --- | --- |
| Run `` `npm test` `` first. She go to `` `school` `` daily. | “go” → “goes” |
| Less queries hit the `` `db` `` table. | “Less” → “Fewer” |
| Call fooBar first. She go to school. | “go” → “goes” |
| She fooBar go to school. | withheld: hidden word in the clause |
| She "sometimes" go to school. | withheld: hidden quotation in the clause |
| `` `git` `` lets go of the lock. | no finding: the code span is the subject |

MissingBe, MissingArticle, NounSubjectAgreement and PastTimeTense read tags
computed over the whole sentence, so they also need the sentence free of
hidden words; a code span elsewhere in it is tagged as a name and does not
withhold them. In the pure package `sentenceInitial` no longer treats the word
after a masked span as the first word of its sentence, which is what kept
“`` `git` `` lets go” from reading as an invitation.

Measured through the production pipeline on about 630,000 words of repository
documentation and 424 dependency READMEs, both dense with inline code: the
change shows 17 further findings and each is a real error (“Depending of your
application”, “does not includes”, “The methods returns”, “using same tree”,
“it's result”). Fifty-two correct sentences written to put a code span in
subject, object and modifier position produce no finding.

**New check.**

| ID | Example | Guard | Fix |
| --- | --- | --- | --- |
| QuantityPlural | I have two brother → brothers; many car in the street; these book are; a lot of friend | A reviewed everyday countable noun that ends its phrase, after “many”, “several”, “various”, “numerous”, “these”, “those”, “a few”, “a lot of”, “lots of”, “a couple of”, “a number of” or two to twelve. Preserve “a two bedroom house”, “ten minute walk”, “many student loans”, “many bus and metro passes”, “a lot of building has been done”, “many fish”, “these kind of” | Yes |

**Corrections.** Wider visibility and a review against learner essays
surfaced false alarms in existing checks. Each now has valid examples in the
shared corpus:

| Check | Now left alone |
| --- | --- |
| MissingTo | “wherever you want and rest”, “the result they wanted and went home” |
| MissingArticle | “visit her cousin” (“her” before a noun is a possessive), “going to dress”, “make conversation” |
| NounSubjectAgreement | “That decision must have been difficult”, “The one she likes is…”, “The rest of the players are…”, British collectives (“The committee are…”) |
| PronounVerbAgreement | “She intended to…”, “He fed the cat”: past forms the dictionary labels only as base verbs |
| AWomen | “They said that women should…”: “that” before a verb introduces a clause |
| PossessiveYour, ItsPossessive | “You're storing strings”, “It's widely used so nobody minds”, “it's something everybody wants”, “When it's necessary good planning helps” |
| YourPredicateAdjective | “for you and your family” |
| ThereIsAgreement | “There's data in the buffer” |
| ModalVerbForm | “as fast as he can to catch the bus”, “whatever we could to help” |
| PastTimeTense | a time more than eight words after the verb (“I am writing about the meal I had in your restaurant last week”) |
| ToTwoToo | “going too far” |

The learner review used a corpus of annotated learner essays that is licensed
for non-commercial research; the corpus and its figures stay outside the
repository. The shared corpus now has **229 rows, 823 positives and
1,437 valid/ambiguous examples**.

## Source and execution contract

- The native adapter loads the pinned dictionary and all rules eagerly. Sequence
  models have immutable, content-addressed identities, so separately constructed
  engines cannot reuse a different dictionary under the same model name.
- Grammar decisions and morphology live in `internal/writing/grammar`, without
  I/O, timers, editor state, or global application state. The adapter converts
  rune offsets to Vale's one-based, inclusive Unicode columns; the existing
  frontend resolver maps them to UTF-16 source ranges.
- Grammar is requested even when its check family is the only selected family.
  Enabling it after a cached result without native evidence starts the missing
  native analysis. Existing queue, cancellation, deadline, error/retry, saving,
  and shutdown behavior remains in effect.
- A grammar finding is withheld when its clause holds a hidden quotation,
  technical token or hard line break; a masked code span ends the clause
  without withholding it ([masked text](#masked-text-and-policy-13-corrections)).
  CountableAmount is an explicit
  exception: its finding spans its complete visible phrase. CommaSplice is
  advisory-only and verifies its own bounded clauses, allowing an opaque
  technical subject without reading hidden contents. Neither exception can
  underline or replace protected text. Removing masked words must never create
  false adjacency for the remaining rules. Formatting and explicit link labels can remain eligible; a fix is
  offered only for an exact, contiguous, editable source slice. Entity encodings,
  changes spanning Markdown delimiters, and implicit reference identifiers never
  receive a destructive replacement. A replacement that crosses an authored
  newline is also withheld; native multi-line constructions remain advisory.
- Only the explicit frontend allowlist can expose native grammar actions. Fixes
  require a reviewed rule, a bounded literal replacement, exact matched text,
  and a fresh document snapshot. Existing Vale style rules stay advisory.
  Article advice covered by an *an another* correction is suppressed.
- Replacements preserve matched capitalization and existing or prevailing
  apostrophe style. Per-review Unicode offset tables and the last
  clause examined avoid rescanning a dense long line once per finding.
- Each rule has its own canonical kind and occurrence identity, so saved Ignore
  decisions do not suppress a different grammar rule. No persistent schema
  change is needed. Context-sensitive grammar has no bulk Apply action.
- Sequence expansion, tagged tokens, pure grammar tokens, alerts, and serialized
  output are bounded. Crossing a limit fails the scan instead of returning a
  silently truncated success. Cancellation remains cooperative inside a native
  scan; the caller and shutdown never wait for that scan to finish.

## Verification and maintenance

`tests/fixtures/writing-grammar.json` contains a reviewed positive
and correct-sentence corpus for every enabled rule. Pure Go tests cover additional
verb forms, ambiguity, Unicode, CRLF, repeated positions, protected boundaries,
and work limits. The embedded adapter checks real alerts, hashes, and source
coordinates. Nested Vale tests exercise dictionary isolation, bounded sequence
loading, cancellation, reuse, and repeated Unicode offsets under the race detector.
The pinned Vale CLI equivalence test exercises the embedded Vale adapter directly;
combined-engine corpus tests additionally verify the Figaro Go findings.

`writing-grammar-native.json` is a checked-in bridge fixture generated through
the production Go profiling adapter and the real Markdown projection. Go tests
verify it against the current engine; frontend tests resolve the same output into
Proofreading cards and safe fixes. CodeMirror component tests exercise Apply,
one-step Undo, Ignore, and rejection of a stale action after editing. The second
batch exercises homophone and multiword replacements across emphasis, distinct
advisory-only modal Ignore, and a dense Unicode line with independent context
caches. The third batch adds compound-subject and question Apply/Undo, adjacent
pronoun Ignore, and independently reviewed object/gerund/name minimal pairs.
The broad batch adds phrase, gerund, comma, ordinal, contraction and number-day
bridge probes, Apply/Undo across emphasis, and advisory conditional Ignore.
Cross-delimiter or cross-line replacements are withheld. Pure regressions cover
literal and clause boundaries, competing split-word advice, repeated Unicode
offsets and the finding limit. The usage batch adds literal/preposition, noun
subject and countable-compound counterexamples, lexical-correction priority,
and Apply/Undo for preposition, agreement, amount, possessive and word-choice edits.

Focused verification:

```sh
npm run test:focus -- writing-grammar
node scripts/vendor-writing.mjs
node scripts/update-writing-grammar-fixtures.mjs
# Review the generated fixture diff; generation does not establish correctness.
go test ./internal/writing/...
(cd third_party/vale && go test -race ./...)
```

Keep licenses and both upstream/bundled hashes in
`internal/writing/styles/Harper/SOURCE.json`; the Go implementations and adapted
phrase mappings record
their native Harper reference version, archive hash, test/source hashes, and
154-rule additional inventory in `internal/writing/grammar/SOURCE.json`. Updating dependencies does not
implicitly enable more rules. Add independent correct-sentence cases before
expanding the allowlist or morphology. Re-run native initialization, full review,
Apply/Undo, typing/save, cancellation/reuse, and shutdown checks for engine changes.

### Learner-corpus evaluation

`node scripts/evaluate-writing-m2.mjs [--output result.json] [--rule ID] file.m2…`
runs the production grammar checks over M2-annotated learner sentences, the
format of the BEA-2019 and CoNLL-2014 corpora. It restores ordinary spacing,
reviews one sentence per paragraph, and reports for each annotated error type
how many edits a finding overlaps and how many it corrects as the annotator
did, and for each rule how many findings sit on an annotation. `--output`
also lists the sentences whose finding sits on no annotation: read those, since
each is a false alarm or an unmarked error. The scoring is pure
(`scripts/writing-m2-evaluation.mjs`); the script only adds the native engine.

Such corpora are licensed for research, are not redistributable and are never
added to this repository; keep the files and their figures outside it. A
correct-text corpus of technical prose does not replace this review: narrative
sentences (“visit her cousin”, “must have been”) exposed the policy 13
false alarms.

## Native verification — 19 September 2026

The [context-expansion report](benchmarks/writing-grammar-context-2026-09-19.md)
compares the 49-check baseline with the then-current 54, including the five new
pronoun/question checks and the final native verification.

The [second-batch comparison and native benchmark](benchmarks/writing-grammar-expansion-2026-09-19.md)
compares the original 21 checks with the then-current 49 and records native Harper coverage.
The results below describe the earlier first batch.

The [paired native benchmark](benchmarks/writing-grammar-2026-09-19.md) and
[raw samples](benchmarks/writing-grammar-2026-09-19.json) cover actual Wails/WebKitGTK
startup, full prose review and rendering, Apply/Undo, persisted Ignore, saving
while analysis is pending, cancellation/reuse, and shutdown. The uninstrumented
Linux binary grows by 1.90 MiB (0.46 MiB as gzip). All six final runs passed.
Windows/macOS runtime behavior remains unmeasured.
