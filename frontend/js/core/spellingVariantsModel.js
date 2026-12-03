/**
 * British and American spellings of one word, and English nouns that take no
 * regular plural. Pure: the caller's dictionary decides which form is valid.
 */

// Pairs no safe spelling pattern derives: [British, American]. A pattern that
// could also turn a typo into a word (“aftre”, “sence”, “thae”) is listed here
// word by word instead.
const variantPairs = [
    ['grey', 'gray'], ['tyre', 'tire'], ['kerb', 'curb'], ['jewellery', 'jewelry'], ['aluminium', 'aluminum'],
    ['cheque', 'check'], ['plough', 'plow'], ['programme', 'program'], ['pyjamas', 'pajamas'], ['sceptic', 'skeptic'],
    ['sceptical', 'skeptical'], ['scepticism', 'skepticism'], ['mould', 'mold'], ['moustache', 'mustache'],
    ['storey', 'story'], ['draught', 'draft'], ['cosy', 'cozy'], ['artefact', 'artifact'], ['aeroplane', 'airplane'],
    ['sulphur', 'sulfur'], ['maths', 'math'], ['licence', 'license'], ['practise', 'practice'], ['judgement', 'judgment'],
    ['acknowledgement', 'acknowledgment'], ['ageing', 'aging'], ['speciality', 'specialty'], ['fulfil', 'fulfill'],
    ['fulfilment', 'fulfillment'], ['enrol', 'enroll'], ['enrolment', 'enrollment'], ['skilful', 'skillful'],
    ['wilful', 'willful'], ['instalment', 'installment'], ['manoeuvre', 'maneuver'], ['enquiry', 'inquiry'],
    ['enquire', 'inquire'], ['yoghurt', 'yogurt'], ['omelette', 'omelet'], ['tyres', 'tires'], ['kerbs', 'curbs'],
    ['cheques', 'checks'], ['ploughs', 'plows'], ['programmes', 'programs'], ['storeys', 'stories'], ['moulds', 'molds'],
    ['artefacts', 'artifacts'], ['draughts', 'drafts'], ['enquiries', 'inquiries'], ['licences', 'licenses'],
    ['defence', 'defense'], ['defences', 'defenses'], ['offence', 'offense'], ['offences', 'offenses'], ['pretence', 'pretense'],
    ['anaemia', 'anemia'], ['anaemic', 'anemic'], ['anaesthetic', 'anesthetic'], ['paediatric', 'pediatric'],
    ['paediatrician', 'pediatrician'], ['oestrogen', 'estrogen'], ['foetus', 'fetus'], ['diarrhoea', 'diarrhea'],
    ['encyclopaedia', 'encyclopedia'], ['haemoglobin', 'hemoglobin'], ['haemorrhage', 'hemorrhage'], ['leukaemia', 'leukemia'],
    ['orthopaedic', 'orthopedic'], ['oesophagus', 'esophagus'], ['faeces', 'feces'], ['centred', 'centered'],
    ...['centre', 'theatre', 'metre', 'litre', 'fibre', 'calibre', 'sombre', 'lustre', 'spectre', 'sabre', 'meagre',
        'kilometre', 'centimetre', 'millimetre'].flatMap(word => {
        const us = `${word.slice(0, -2)}er`;
        return [[word, us], [`${word}s`, `${us}s`]];
    }),
];
const american = new Map(variantPairs), british = new Map(variantPairs.map(([uk, us]) => [us, uk]));
// Productive patterns in word endings, tried on every match; the dictionary rejects non-words.
const derived = 's?$|ed$|ing$|ite|able|ful|less|hood|ly$|er|ist|ism';
const verbal = 'e[sdr]?$|es$|ers$|ing$|ations?$|able$';
const toAmerican = [
    [new RegExp(`our(?=${derived})`, 'gu'), 'or'], [new RegExp(`is(?=${verbal})`, 'gu'), 'iz'], [/ys(?=e[sd]?$|ing$)/gu, 'yz'],
    [/ll(?=ed$|ing$|ers?$|ors?$|ous$)/gu, 'l'], [/ogue(?=s?$)/gu, 'og'],
];
const toBritish = [
    [new RegExp(`or(?=${derived})`, 'gu'), 'our'], [new RegExp(`iz(?=${verbal})`, 'gu'), 'is'], [/yz(?=e[sd]?$|ing$)/gu, 'ys'],
    [/(?<=[aeiou])l(?=ed$|ing$|ers?$|ors?$|ous$)/gu, 'll'], [/og(?=s?$)/gu, 'ogue'],
];

function listedVariant(word, language, knows) {
    const listed = language === 'en-US' ? american.get(word) : british.get(word);
    return listed && knows(listed) ? listed : null;
}

/**
 * The spelling of `word` in the active English variety, when `word` is the
 * other variety's spelling of a word `knows` accepts. Lowercase in and out.
 */
export function regionalSpelling(word, language, knows) {
    if (language !== 'en-US' && language !== 'en-GB' || !/^[a-z]{4,}$/u.test(word)) return null;
    const listed = listedVariant(word, language, knows);
    if (listed || word.length < 5) return listed;
    for (const [pattern, replacement] of language === 'en-US' ? toAmerican : toBritish) {
        for (const match of word.matchAll(pattern)) {
            const candidate = word.slice(0, match.index) + replacement + word.slice(match.index + match[0].length);
            if (candidate !== word && knows(candidate)) return candidate;
        }
    }
    return null;
}

// Plural already (children, firemen) or uncountable in ordinary use.
const irregularPlurals = new Set(['children', 'people', 'men', 'women', 'feet', 'teeth', 'mice', 'geese', 'oxen', 'lice',
    'cattle', 'police', 'sheep', 'deer', 'aircraft', 'offspring']);
const massNouns = new Set(['advice', 'baggage', 'bedding', 'childcare', 'clothing', 'courage', 'cutlery', 'electricity',
    'equipment', 'evidence', 'feedback', 'firmware', 'footwear', 'furniture', 'garbage', 'glassware', 'hardware',
    'healthcare', 'homework', 'housework', 'ignorance', 'information', 'jewellery', 'jewelry', 'knowledge', 'laughter',
    'leisure', 'livestock', 'luck', 'luggage', 'machinery', 'mail', 'malware', 'music', 'patience', 'poetry', 'pollution',
    'progress', 'publicity', 'rubbish', 'scenery', 'software', 'stuff', 'sunshine', 'traffic', 'underwear', 'violence',
    'weather', 'wealth', 'wildlife']);

/** Why a known noun takes no added “s”: 'plural' (children), 'mass' (information), or ''. */
export function unpluralizedEnglishNoun(stem, knows) {
    if (irregularPlurals.has(stem)) return 'plural';
    const men = /^(.+)men$/u.exec(stem);
    if (men && knows(men[1] + 'man')) return 'plural';
    return massNouns.has(stem) ? 'mass' : '';
}
