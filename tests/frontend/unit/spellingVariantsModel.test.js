import { regionalSpelling, unpluralizedEnglishNoun } from '../../../frontend/js/core/spellingVariantsModel.js';

const us = new Set(['gray', 'tire', 'curb', 'jewelry', 'color', 'colors', 'favorite', 'neighborhood', 'center', 'centers', 'centered', 'theater',
    'organize', 'organized', 'organization', 'analyze', 'traveled', 'traveling', 'catalog', 'defense', 'license', 'program', 'the', 'after', 'sense', 'form', 'other']);
const gb = new Set(['grey', 'tyre', 'kerb', 'jewellery', 'colour', 'colours', 'favourite', 'neighbourhood', 'centre', 'centres', 'centred', 'theatre',
    'organise', 'organised', 'organisation', 'analyse', 'travelled', 'travelling', 'catalogue', 'defence', 'licence', 'programme', 'tire', 'tournament']);

test.each([
    ['grey', 'gray'], ['tyre', 'tire'], ['kerb', 'curb'], ['jewellery', 'jewelry'], ['colour', 'color'], ['colours', 'colors'],
    ['favourite', 'favorite'], ['neighbourhood', 'neighborhood'], ['centre', 'center'], ['centres', 'centers'], ['centred', 'centered'],
    ['theatre', 'theater'], ['organise', 'organize'], ['organised', 'organized'], ['organisation', 'organization'], ['analyse', 'analyze'],
    ['travelled', 'traveled'], ['travelling', 'traveling'], ['catalogue', 'catalog'], ['defence', 'defense'], ['licence', 'license'],
    ['programme', 'program'],
])('the British spelling %s is %s in American English, and the reverse in British English', (british, american) => {
    expect(regionalSpelling(british, 'en-US', word => us.has(word))).toBe(american);
    expect(regionalSpelling(american, 'en-GB', word => gb.has(word))).toBe(british);
});

test('a typo that a spelling pattern could turn into a word is not called a regional spelling', () => {
    // “thae” → “the”, “aftre” → “after”, “sence” → “sense”, “fourm” → “form”, “othre” → “other”.
    for (const typo of ['thae', 'aftre', 'sence', 'fourm', 'othre']) expect(regionalSpelling(typo, 'en-US', word => us.has(word))).toBeNull();
    // “tornament” lacks a letter; it is not American for “tournament”.
    expect(regionalSpelling('tornament', 'en-GB', word => gb.has(word))).toBeNull();
});

test('a variant needs a dictionary word in the active variety, a lowercase English word and an English variety', () => {
    expect(regionalSpelling('grey', 'en-US', () => false)).toBeNull();
    expect(regionalSpelling('Grey', 'en-US', word => us.has(word))).toBeNull();
    expect(regionalSpelling('grey', 'es', word => us.has(word))).toBeNull();
    expect(regionalSpelling('gray', 'en-US', word => us.has(word))).toBeNull();
});

test('plural and uncountable nouns take no added “s”, while ordinary and look-alike nouns do', () => {
    const knows = word => ['fireman', 'woman', 'chairman'].includes(word);
    for (const stem of ['children', 'people', 'women', 'firemen', 'chairmen', 'feet', 'sheep']) expect(unpluralizedEnglishNoun(stem, knows)).toBe('plural');
    for (const stem of ['information', 'equipment', 'furniture', 'advice', 'software', 'feedback']) expect(unpluralizedEnglishNoun(stem, knows)).toBe('mass');
    // “specimen” and “regimen” end in “men” without being plurals of “-man”.
    for (const stem of ['specimen', 'regimen', 'omen', 'installer', 'meeting', 'report']) expect(unpluralizedEnglishNoun(stem, knows)).toBe('');
});
