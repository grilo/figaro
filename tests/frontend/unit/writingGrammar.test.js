import fixtures from '../../fixtures/writing-grammar-native.json';
import { analyzeWriting } from '../../../frontend/vendored/writing/runtime.js';
import { resolveWritingFindings, valeWritingObservations, writingEngineConfiguration } from '../../../frontend/js/core/writingAnalysisModel.js';
import { createWritingGrammarContext, writingGrammarRules, writingGrammarReplacements, writingGrammarVersion } from '../../../frontend/js/core/writingGrammarModel.js';

async function review(fixture) {
    const { projection, observations } = await analyzeWriting(fixture.source);
    expect(projection.text).toBe(fixture.projectionText);
    const native = valeWritingObservations(fixture.native, projection);
    return resolveWritingFindings({ source: fixture.source, projection, observations: [...observations, ...native], preferences: { lenses: ['grammar'], language: 'en-US' } });
}
test.each(fixtures.fixtures.map(f => [f.rule, f]))('reviewed native %s maps to Proofreading with only approved actions', async (_, fixture) => {
    const finding = (await review(fixture)).findings.find(item => item.members.some(x => x.raw.rule === fixture.rule));
    expect(finding).toBeDefined();
    expect(finding.lens).toBe('grammar');
    expect(finding.title).toBe(writingGrammarRules[fixture.rule].title);
    expect(finding.intent).toBe(fixture.rule);
    expect(finding.sourceText).toBe(fixture.actual);
    expect(finding.fixes.map(fix => fix.replacement).sort()).toEqual([...fixture.replacements].sort());
    for (const fix of finding.fixes) expect(fixture.source.slice(fix.from, fix.to)).toBe(fix.expected);
});
test.each(fixtures.probes.map(f => [f.name, f]))('grammar preserves Markdown context: %s', async (_, fixture) => {
    const result = await review(fixture);
    const grammar = result.findings.filter(item => writingGrammarRules[item.intent] && !item.suppressed);
    if (fixture.withheld) { expect(grammar).toEqual([]); return; }
    expect(grammar).toHaveLength(fixture.count || 1);
    for (const finding of grammar) {
        expect(finding.intent).toBe(fixture.rule);
        expect(finding.fixes.length > 0).toBe(fixture.fix);
        for (const fix of finding.fixes) expect(fixture.source.slice(fix.from, fix.to)).toBe(fix.expected);
        // Where the sentence leaves more than one correction, each reaches the
        // writer as its own fix, the default first.
        if (fixture.replacements) expect(finding.fixes.map(fix => fix.replacement)).toEqual(fixture.replacements);
    }
    if (fixture.name === 'double article overlap') expect(result.findings.filter(f => f.kind === 'grammar.article' && !f.suppressed)).toEqual([]);
});
test('grammar configuration and allowlist cannot grant arbitrary native fixes', () => {
    expect(writingEngineConfiguration.grammar).toBe(writingGrammarVersion);
    expect(Object.keys(writingGrammarRules).sort()).toEqual(fixtures.fixtures.map(f => f.rule).sort());
    for (const Check of ['Harper.Unreviewed', 'Microsoft.Passive', 'Harper.TheMy']) expect(writingGrammarReplacements({ Check, Action: { Name: 'replace', Params: ['bad'] } })).toEqual([]);
    expect(writingGrammarReplacements({ Check: 'Harper.BetterOffWith', Action: { Name: 'edit', Params: ['delete'] } })).toEqual([]);
    expect(writingGrammarReplacements({ Check: 'Harper.BetterOffWith', Action: { Name: 'replace', Params: ['safe', '\nunsafe', 9, 'safe'] } })).toEqual(['safe']);
});

test('dense single-line grammar preserves Unicode positions and per-review protected context', () => {
    const fragment = '😀 Your welcome. ';
    const text = fragment.repeat(500);
    const projection = { text, units: Array.from({ length: text.length }, (_, from) => ({ char: text[from], from, to: from + 1 })), regions: [{ start: 0, end: text.length }] };
    const alerts = Array.from({ length: 500 }, (_, i) => ({ Line: 1, Span: [i * 16 + 3, i * 16 + 6], Check: 'FigaroGrammar.YourPredicateAdjective', Match: 'Your' }));
    const findings = valeWritingObservations({ stdin: alerts }, projection);
    expect(findings).toHaveLength(500);
    findings.forEach((finding, i) => {
        expect(finding.from).toBe(i * fragment.length + 3);
        expect(text.slice(finding.from, finding.to)).toBe('Your');
    });
    // Hidden text withholds the clause it touches, not the rest of the block.
    const masked = { ...projection, units: projection.units.map((unit, i) => i === 2 ? { ...unit, hidden: true } : unit) };
    expect(valeWritingObservations({ stdin: alerts }, masked).map(finding => finding.from)).toEqual(findings.slice(1).map(finding => finding.from));
    expect(valeWritingObservations({ stdin: alerts.slice(0, 1) }, projection)).toHaveLength(1);
});

// `[code]` stands for a masked span, `{word}` for hidden text and `\\` for a
// hard line break; `|` marks the finding.
function contextOf(marked, sentences) {
    const units = [], regions = [];
    let from = -1, to = -1, start = 0;
    for (const paragraph of marked.split('\n\n')) {
        for (let i = 0; i < paragraph.length; i++) {
            const char = paragraph[i];
            if (char === '|') { if (from < 0) from = units.length; else to = units.length; continue; }
            if (char === '[') { i = paragraph.indexOf(']', i); units.push({ char: '\uFFFC', from: -1, to: -1 }); continue; }
            if (char === '\\') { units.push({ char: '\n', from: -1, to: -1 }); continue; }
            if (char === '{') {
                const end = paragraph.indexOf('}', i);
                for (let at = i + 1; at < end; at++) units.push({ char: ' ', from: units.length, to: units.length + 1, hidden: true });
                i = end; continue;
            }
            units.push({ char, from: units.length, to: units.length + 1 });
        }
        regions.push({ start, end: units.length });
        units.push({ char: '\n', from: -1, to: -1 }, { char: '\n', from: -1, to: -1 });
        start = units.length;
    }
    const text = units.map(unit => unit.char).join('');
    const found = sentences && [...text.matchAll(/[^.!?\n]+[.!?]?/gu)].map(match => ({ start: match.index, end: match.index + match[0].length }));
    return context => createWritingGrammarContext({ text, units, regions, sentences: found })(from, to, context);
}
test.each([
    ['a visible paragraph', 'She |go| to school.', true],
    ['code in another sentence', 'Run [code] first. She |go| to school. Then run [code].', true],
    ['code beside the clause', 'With [code] she |go| to [code] daily.', true],
    ['hidden text in another clause', 'She |go| to school, says {fooBar}.', true],
    ['hidden text beyond a code span', '{fooBar} and [code] she |go| to [code] with {fooBar}.', true],
    ['hidden text in another paragraph', 'Call {fooBar}.\n\nShe |go| to school.', true],
    ['hidden text before the finding', 'She {"sometimes"} |go| to school.', false],
    ['hidden text after the finding', 'She |go| to {fooBar} daily.', false],
    ['hidden text inside the finding', 'She |g{x}o| to school.', false],
    ['an apostrophe inside a word', 'She doesn\'t |go| near {fooBar}.', false],
    ['a mark that ends the clause', 'She |go| home (see {fooBar}).', true],
    ['a hard line break in the clause', 'She |go| to\\school.', false],
])('grammar context withholds only a clause that holds hidden text: %s', (_, marked, shown) => {
    expect(contextOf(marked)()).toBe(shown);
});
test('a check that reads tags needs its sentence free of hidden words, not of code spans', () => {
    expect(contextOf('They |ready|, like {fooBar}. We left.', true)('sentence')).toBe(false);
    expect(contextOf('They |ready|, like {fooBar}. We left.', true)('clause')).toBe(true);
    expect(contextOf('They |ready|, like [code]. We left.', true)('sentence')).toBe(true);
    expect(contextOf('We left {fooBar}. They |ready| now.', true)('sentence')).toBe(true);
    // Without sentence boundaries the paragraph stands in for the sentence.
    expect(contextOf('We left {fooBar}. They |ready| now.')('sentence')).toBe(false);
    for (const name of ['MissingBe', 'MissingArticle', 'NounSubjectAgreement', 'PastTimeTense']) expect(writingGrammarRules[`FigaroGrammar.${name}`].context).toBe('sentence');
});
test('many findings in one long clause examine it once', () => {
    const text = 'word '.repeat(4000);
    let reads = 0;
    const units = Array.from(text, (char, from) => ({ get char() { reads++; return char; }, from, to: from + 1 }));
    const eligible = createWritingGrammarContext({ text, units, regions: [{ start: 0, end: text.length }] });
    for (let from = 0; from < text.length; from += 5) expect(eligible(from, from + 4)).toBe(true);
    expect(reads).toBeLessThan(text.length * 8);
});
