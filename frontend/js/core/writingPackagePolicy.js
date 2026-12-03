/** Conservative policy for package advice over the existing prose projection. */
import { writingInclusiveContext } from './writingContextModel.js';
export const readabilityOptions = Object.freeze({ age: 16, minWords: 25, threshold: 5 / 7 });
export const writingEditorialPolicyVersion = '11';

// Review a small set of generic roles/expressions, never infer a person's identity.
export const inclusiveAlternatives = new Map([
    ['chairman', ['chair', 'chairperson']], ['chairwoman', ['chair', 'chairperson']],
    ['mankind', ['humankind', 'humanity']], ['manpower', ['workforce']],
    ['man-made', ['artificial', 'manufactured']], ['blacklist', ['blocklist']],
    ['whitelist', ['allowlist']],
]);
const inclusiveAdvice = new Set(['obviously', 'simply', 'easy', 'easily', 'clearly']);
// Broader contextual advice does not authorize an unchecked identity/title rewrite.
export const inclusiveAdvisoryRules = Object.freeze([
    'cameraman-camerawoman', 'cameramen-camerawomen', 'chairmen-chairwomen',
    'chick-cop-policeman', 'policemen-policewomen', 'fireman-firewoman',
    'firemen-firewomen', 'postman-postwoman', 'postmen-postwomen',
    'repairman-repairwoman', 'repairmen-repairwomen', 'saleslady-salesman',
    'salesmen-saleswomen', 'spokesman-spokeswoman', 'spokesmen-spokeswomen',
    'councilman-councilwoman', 'councilmen-councilwomen', 'foreman-forewoman',
    'foremen-forewomen', 'middleman-middlewoman', 'middlemen-middlewomen',
    'manhour', 'manhours', 'manmade',
    'manned', 'unmanned', 'blacklisted',
    'blacklisting', 'whitelisted', 'whitelisting',
    'basically', 'just', 'of-course',
    'everyone-knows', 'straightforward', 'obvious',
    'simple', 'easy', 'deaf-to',
    'handicapped-parking', 'wheelchair-bound', 'suffers-from-disabilities',
    'suffers-from-md', 'freshman', 'freshmen-freshwomen', 'sanity-check', 'handicapped',
]);
// Every gendered occupation is reviewed alike: “fisherman” as much as “fireman”.
// Folklore, history and idiom (“caveman”, “nobleman”, “henchman”) are not roles to rename.
const genderedRoleRule = /^[a-z]+m[ae]n-[a-z]+wom[ae]n$/u;
const unreviewedRoleRules = /^(?:bog(?:e?y|ie)m[ae]n|boog(?:ey|ie)m[ae]n|cavem[ae]n|hangm[ae]n|henchm[ae]n|sandm[ae]n|superm[ae]n|countrym[ae]n|noblem[ae]n|statesman|journeym[ae]n)-/u;
// Only the marked feminine form is reviewed; “waiter” and “steward” are neutral.
const feminineRoleWords = new Set(['waitress', 'waitresses', 'stewardess', 'stewardesses', 'authoress', 'poetess']);
// Computing's master/slave pairing, not a master's degree or a master bedroom.
const pairedTerms = /^(?:masters?|slaves?)$/u;
// Concise alternatives named in the advice. Other role rules name the package's first two.
const inclusiveRoleAlternatives = new Map(Object.entries({
    fireman: ['firefighter'], firewoman: ['firefighter'], firemen: ['firefighters'], policeman: ['police officer'],
    policewoman: ['police officer'], policemen: ['police officers'], policewomen: ['police officers'],
    salesman: ['salesperson'], saleswoman: ['salesperson'], salesmen: ['salespeople'], saleswomen: ['salespeople'],
    postman: ['postal worker', 'mail carrier'], mailman: ['mail carrier', 'postal worker'], postmen: ['postal workers'],
    mailmen: ['mail carriers'], spokesman: ['spokesperson'], spokeswoman: ['spokesperson'], spokesmen: ['spokespeople'],
    businessman: ['businessperson'], businesswoman: ['businessperson'], businessmen: ['businesspeople'],
    congressman: ['member of Congress', 'legislator'], congresswoman: ['member of Congress', 'legislator'],
    councilman: ['council member'], councilwoman: ['council member'], fisherman: ['fisher', 'angler'], fishermen: ['fishers', 'anglers'],
    foreman: ['supervisor'], foremen: ['supervisors'], repairman: ['technician', 'repairer'], repairmen: ['technicians'],
    cameraman: ['camera operator'], cameramen: ['camera operators'], workman: ['worker'], workmen: ['workers'],
    craftsman: ['artisan', 'craftsperson'], craftsmen: ['artisans'], handyman: ['repairer', 'maintenance worker'],
    weatherman: ['weather forecaster', 'meteorologist'], anchorman: ['anchor'], middleman: ['intermediary', 'go-between'],
    layman: ['layperson'], laymen: ['laypeople'], doorman: ['door attendant', 'concierge'],
    waitress: ['server'], waitresses: ['servers'], stewardess: ['flight attendant'], stewardesses: ['flight attendants'],
    authoress: ['author'], poetess: ['poet'], freshman: ['first-year student'], freshmen: ['first-year students'],
    handicapped: ['disabled', 'accessible'], 'sanity check': ['check', 'validation'],
    'man-hours': ['staff hours', 'hours of work'], 'man hours': ['staff hours', 'hours of work'], manhours: ['staff hours', 'hours of work'],
    'man-hour': ['staff hour'], 'man hour': ['staff hour'], manhour: ['staff hour'], manned: ['staffed', 'crewed'],
    unmanned: ['uncrewed', 'unstaffed'], manmade: ['artificial', 'manufactured'], blacklisted: ['blocklisted'],
    blacklisting: ['blocklisting'], whitelisted: ['allowlisted'], whitelisting: ['allowlisting'],
    'wheelchair-bound': ['uses a wheelchair'], 'wheelchair bound': ['uses a wheelchair'], 'confined to a wheelchair': ['uses a wheelchair'],
    master: ['primary', 'main'], masters: ['primaries'], slave: ['replica', 'secondary'], slaves: ['replicas', 'secondaries'],
}));
function inclusiveRole(raw, word) {
    if (feminineRoleWords.has(word)) return true;
    return (genderedRoleRule.test(raw.ruleId) && !unreviewedRoleRules.test(raw.ruleId) || inclusiveAdvisoryRules.includes(raw.ruleId))
        && /(?:m[ae]n|wom[ae]n)$/u.test(word);
}
function pairedTerm(raw, word, { text, regions }) {
    if (!pairedTerms.test(word)) return false;
    const region = regions.find(item => item.start <= raw.from && item.end >= raw.to);
    const context = region ? text.slice(region.start, region.end) : '';
    return /\bmasters?\b/iu.test(context) && /\bslaves?\b/iu.test(context);
}

/**
 * The possessive of a reviewed role (“the policeman's union”) is one word to
 * the package's tokenizer, which then misses it. Report the role itself.
 */
export function inclusivePossessiveObservations({ text, units }) {
    const observations = [];
    for (const match of text.matchAll(/(?<![\p{L}\p{N}-])(\p{L}+(?:m[ae]n|ess))['’]s(?![\p{L}\p{N}])/giu)) {
        const word = match[1].toLowerCase(), from = match.index, to = from + match[1].length;
        if (!inclusiveRoleAlternatives.has(word) || inclusiveAlternatives.has(word)
            || units.slice(from, to).some(unit => unit.from < 0 || unit.hidden)) continue;
        observations.push({ engine: 'figaro', version: writingEditorialPolicyVersion, package: 'figaro-writing', rule: 'figaro-inclusive-role',
            from, to, actual: match[1], replacements: [], alternatives: inclusiveRoleAlternatives.get(word), severity: 'suggestion',
            evidenceFamily: 'local-rule', native: { possessive: match[0] } });
    }
    return observations;
}

// Unknown pronunciations in these families are intentionally left to the author.
export function reviewedArticle(word) {
    if (/^(?:unicorns?|uniforms?|unions?|units?|united|unique|unilateral|universal|universities|university|universe|useful|useless|usual|user|users|utensils?|utilities|utility|european|eulogy|euphemism|euphoric|one|once)(?:['’-].*)?$/i.test(word)) return 'a';
    if (/^(?:honest|honesty|honou?r|honou?rable|heir|heiress|hour|hours|hourly)(?:['’-].*)?$/i.test(word)) return 'an';
    if (/^(?:u|eu|herb|historic|SQL|URL)/i.test(word)) return null;
    return undefined;
}

export function writingPackageObservation(raw, projection) {
    const { text, units, regions } = projection;
    if (raw.rule === 'retext-equality') {
        const word = raw.actual.toLowerCase();
        if (inclusiveAlternatives.has(word)) return { ...raw, replacements: inclusiveAlternatives.get(word), note: undefined };
        const context = writingInclusiveContext(raw, projection);
        const role = inclusiveRole(raw, word), paired = pairedTerm(raw, word, projection);
        if (context.skip || !(inclusiveAdvice.has(word) || inclusiveAdvisoryRules.includes(raw.ruleId) || role || paired)) return null;
        const alternatives = inclusiveRoleAlternatives.get(word) || (role ? raw.replacements.slice(0, 2) : []);
        return { ...raw, replacements: [], alternatives, note: paired ? undefined : context.note, adviceType: context.adviceType };
    }
    if (raw.rule === 'retext-indefinite-article') {
        const following = text.slice(raw.to).match(/^[ \t\n]+([\p{L}][\p{L}’'-]*)/u)?.[1];
        // Reviewed exceptions are emitted independently, including errors the package misses.
        if (following && reviewedArticle(following) !== undefined) return null;
    }
    if (raw.rule === 'retext-readability') {
        if (!regions.some(region => region.type === 'paragraph' && region.start <= raw.from && region.end >= raw.to)) return null;
        if (units.slice(raw.from, raw.to).some(unit => unit.from < 0 || unit.hidden)) return null;
        return raw;
    }
    if (raw.rule !== 'retext-sentence-spacing') return raw;
    // Underline actual words around the gap, so both the location and Before/After
    // remain meaningful. Never bridge a masked quotation or a Markdown line break.
    const before = text.slice(0, raw.from).match(/\p{L}[\p{L}’'-]*[.!?]+$/u);
    const after = text.slice(raw.to).match(/^\p{L}[\p{L}’'-]*/u);
    if (!before || !after || !/^ {2,}$/.test(raw.actual) || text.slice(raw.from, raw.to) !== raw.actual) return null;
    const from = raw.from - before[0].length, to = raw.to + after[0].length;
    if (!regions.some(region => region.start <= from && region.end >= to)
        || units.slice(from, to).some(unit => unit.from < 0 || unit.hidden)) return null;
    return { ...raw, from, to, actual: text.slice(from, to), replacements: [before[0] + ' ' + after[0]],
        native: { ...raw.native, preferred: 'space' } };
}
