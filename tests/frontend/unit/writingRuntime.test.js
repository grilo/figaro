import { analyzeRetext, analyzeWriting, prepareWritingSource } from '../../../frontend/vendored/writing/runtime.js';
import { resolveWritingFindings } from '../../../frontend/js/core/writingAnalysisModel.js';
import editorial from '../../fixtures/writing-editorial.json';

test('shared prose projection preserves slash and dot alternatives while protecting explicit paths', () => {
    const source = 'writting/editting writting.editting src/file.md ../teh /var/teh';
    const projection = prepareWritingSource(source);
    expect(projection.text).toContain('writting/editting writting.editting');
    expect(projection.text).not.toContain('file.md');
    expect(projection.text).not.toContain('teh');
});
const preferences = { primary: 'plain', overlays: ['direct', 'repetition'], profile: 'direct' };

test('writing lenses exclude defined and undefined footnote markers while checking footnote prose', async () => {
    const source = '😀 We utilize it[^utilize] and [^markdownreferences]. [^was written]\r\n\r\n[^utilize]: The report was written by Maya in order to help.\r\n\r\nAn inline note ^[We utilize it].';
    const data = await analyzeWriting(source);
    expect(data.projection.text).not.toContain('markdownreferences');
    const ranges = [...source.matchAll(/\[\^[^\]\r\n]+\]/g)].map(match => ({ from: match.index, to: match.index + match[0].length }));
    expect(data.projection.units.filter(unit => !unit.hidden && unit.from >= 0)
        .some(unit => ranges.some(range => range.from <= unit.from && unit.to <= range.to))).toBe(false);
    const result = resolveWritingFindings({ source, ...data, preferences: { lenses: ['plain', 'direct'], language: 'en-US' } });
    const findings = result.groups.flatMap(group => group.findings);
    expect(findings.filter(item => item.kind === 'syntax.passive')).toHaveLength(1);
    expect(findings.filter(item => item.actual === 'utilize')).toHaveLength(2);
    for (const finding of findings) expect(ranges.some(range => finding.from < range.to && finding.to > range.from)).toBe(false);
});

test('a bare URL inside square brackets keeps the surrounding prose reviewable at exact offsets', async () => {
    // GFM links these only after parsing and gives the split text no source positions.
    const source = '# Use [www.example.com] now\n\nWe utilize [https://example.com/a] and [the site][https://example.org] daily.\n\n- The the [http://x.org] item';
    const data = await analyzeWriting(source);
    for (const unit of data.projection.units.filter(item => item.safe && !item.hidden && item.from >= 0)) {
        expect(source.slice(unit.from, unit.to)).toBe(unit.char);
    }
    expect(data.projection.text).not.toContain('https://example.com/a');
    const result = resolveWritingFindings({ source, ...data, preferences: { lenses: ['plain', 'repetition'], language: 'en-US' } });
    const findings = result.groups.flatMap(group => group.findings);
    for (const actual of ['utilize', 'The the']) {
        const finding = findings.find(item => item.actual === actual);
        expect(source.slice(finding.from, finding.to)).toBe(actual);
    }
});

test('wrapped list items and indented or space-trailed continuation lines stay reviewable at exact offsets', async () => {
    // Markdown strips a continuation line's indentation and spaces before a line
    // ending from the text; the projection must skip them, not drop the prose.
    const source = '- We utilize this tool and the\n  the report was written by Maya.\n\n1. Wrapped in order to\n   check (every item) here.\n\nTrailing \n   spaces utilize \r\n\tthis.';
    const data = await analyzeWriting(source);
    expect(data.projection.text).toContain('tool and the\nthe report was written by Maya.');
    expect(data.projection.text).toContain('Wrapped in order to\ncheck (every item) here.');
    expect(data.projection.text).toContain('Trailing\nspaces utilize\nthis.');
    for (const unit of data.projection.units.filter(item => item.safe && item.from >= 0)) {
        expect(source.slice(unit.from, unit.to)).toBe(unit.char);
    }
    const result = resolveWritingFindings({ source, ...data, preferences: { lenses: ['plain', 'direct', 'repetition', 'grammar'], language: 'en-US' } });
    const findings = result.groups.flatMap(group => group.findings);
    expect(findings.filter(item => item.actual === 'utilize').map(item => source.slice(item.from, item.to))).toEqual(['utilize', 'utilize']);
    expect(findings.find(item => item.actual === 'in order to')).toMatchObject({ fixes: [expect.objectContaining({ replacement: 'to' })] });
    expect(findings.find(item => item.kind === 'syntax.passive')).toBeTruthy();
    expect(findings.some(item => item.kind === 'grammar.unmatched-pair')).toBe(false);
    // The repeated word spans stripped indentation, so it is advice without an edit.
    const repeated = findings.find(item => item.kind === 'grammar.repeated-word');
    expect(source.slice(repeated.from, repeated.to)).toBe('the\n  the');
    expect(repeated.fixes).toEqual([]);
});

test('pinned retext checks emit real passive, simplification, and repeated-word evidence', () => {
    const data = analyzeRetext('The report was written in order to help. The the team will utilize it.');
    expect([...new Set(data.observations.map(item => item.rule))].sort()).toEqual(['retext-passive', 'retext-repeated-words', 'retext-simplify']);
    expect(data.observations.find(item => item.rule === 'retext-passive')).toMatchObject({ actual: 'written', from: 15, to: 22, replacements: [] });
    expect(data.observations.find(item => item.rule === 'retext-repeated-words')).toMatchObject({ actual: 'The the', replacements: ['the'] });
});

test.each([
    ['😀 é\r\nWe utilize it.', 'use'],
    ['We work in order\nto help.', 'to'],
    ['The the team helps.', 'The'],
])('writing fixes preserve source offsets across Unicode, line endings, and case: %s', (source, replacement) => {
    const data = analyzeRetext(source);
    const result = resolveWritingFindings({ source, ...data, preferences });
    const fix = result.findings.find(item => item.fixes.length).fixes[0];
    expect(fix.replacement).toBe(replacement);
    expect(source.slice(fix.from, fix.to)).toBe(fix.expected);
});

test('writing entity/escape projections remain explanatory when edits would rewrite source syntax', () => {
    const source = 'We utilize it in&#32;order to help. We utilize it again.';
    const data = analyzeRetext(source);
    const result = resolveWritingFindings({ source, ...data, preferences });
    expect(result.findings.filter(item => item.kind === 'style.wordiness')[0].fixes).toEqual([]);
    expect(result.findings.filter(item => item.kind === 'lexicon.complex-word')).toHaveLength(2);
});

test('writing analysis never treats unfinished frontmatter as prose', () => {
    expect(analyzeRetext('---\nwriting-language: en-US\nutilize: in order to').observations).toEqual([]);
});

test.each(editorial)('reviewed writing fixture: $name', async ({ source, lenses, language = 'en-US', expected, workerExpected = expected }) => {
    const data = language.startsWith('en-') ? await analyzeWriting(source) : { observations: [] };
    const result = resolveWritingFindings({ source, ...data, preferences: { ...preferences, lenses } });
    expect(result.groups.flatMap(group => group.findings.map(item => item.kind)).sort()).toEqual(workerExpected.slice().sort());
});

test('Grammar & punctuation uses the pinned article checker and preserves sentence capitalization', () => {
    const source = '😀 A example is useful. It takes a hour. This is an useful idea , yes,, indeed.';
    const data = analyzeRetext(source);
    const result = resolveWritingFindings({ source, ...data, preferences: { lenses: ['grammar'], language: 'en-US' } });
    expect(result.rejected).toBe(0);
    const findings = result.groups.flatMap(group => group.findings);
    expect(findings.map(item => item.kind)).toEqual(['grammar.article', 'grammar.article', 'grammar.article', 'grammar.punctuation-spacing', 'grammar.repeated-comma']);
    expect(findings[0].sources[0]).toMatchObject({ rule: 'retext-indefinite-article', version: '5.0.0' });
    expect(findings.map(item => item.fixes[0].replacement)).toEqual(['An', 'an', 'a', 'idea,', ',']);
});

test.each([
    'Use a useful idea and an ordinary example. Wait... Really?!',
    'Use a "safe" example. Use a “safe” example. Use a `URL` endpoint.',
    'A\n\nexample in another paragraph.',
    '> a example ,\n\n`a example ,` and $a example$\n\n```txt\na example ,\n```',
])('Grammar & punctuation respects valid prose and protected context: %s', source => {
    const result = resolveWritingFindings({ source, ...analyzeRetext(source), preferences: { lenses: ['grammar'] } });
    expect(result.count).toBe(0);
});

test('Consistency maps fixes through Unicode and Markdown while protecting technical and quoted variants', () => {
    const source = '😀 Send an **email**. Another e-mail arrived. The PDF contains a pdf. `website` and web site. "offline" and off-line.';
    const result = resolveWritingFindings({ source, ...analyzeRetext(source), preferences: { lenses: ['consistency'] } });
    expect(result.rejected).toBe(0);
    const findings = result.groups.flatMap(group => group.findings);
    expect(findings.map(item => item.actual)).toEqual(['email', 'e-mail', 'PDF', 'pdf']);
    expect(findings.map(item => item.fixes[0].replacement)).toEqual(['e-mail', 'email', 'pdf', 'PDF']);
    const fix = findings[0].fixes[0];
    expect(source.slice(0, fix.from) + fix.replacement + source.slice(fix.to)).toContain('**e-mail**');
    const entity = 'An e&#45;mail arrived. Another email arrived.';
    const advisory = resolveWritingFindings({ source: entity, ...analyzeRetext(entity), preferences: { lenses: ['consistency'] } });
    expect(advisory.groups[0].findings[0].fixes).toEqual([]);
});

test('Readability uses real sentence boundaries and remains advisory across Markdown emphasis', () => {
    const long = 'Before we publish the final report, we need to review the examples with the team, check every figure against the source material, explain the remaining limitations to our readers, and decide which recommendations should appear in the introduction.';
    const source = `# Overview\n\nShort sentence. ${long.replace('final report', '**final report**')}\n\nAnother short sentence.`;
    const result = resolveWritingFindings({ source, ...analyzeRetext(source), preferences: { lenses: ['readability'] } });
    expect(result.rejected).toBe(0); expect(result.count).toBe(2);
    const finding = result.groups[0].findings.find(f => f.kind === 'readability.long-sentence');
    expect(finding.kind).toBe('readability.long-sentence');
    expect(source.slice(finding.from, finding.to)).toContain('**final report**');
    expect(finding.message).toMatch(/contains \d+ words/);
    expect(finding.fixes).toEqual([]);
});

test('writing prose protects wiki destinations, fragments and embeds while mapping only explicit labels', () => {
    const source = 'We utilize prose. [[utilize]] [[utilize#heading]] [[utilize|our reference]] ![[utilize]] ![[Target|utilize]] [[Target|**utilize**]] [utilize](utilize.md)';
    const projection = prepareWritingSource(source);
    const visible = projection.units.filter(unit => !unit.hidden && unit.from >= 0).map(unit => unit.char).join('');
    expect(visible.match(/utilize/g)).toHaveLength(3);
    expect(visible).not.toContain('Target'); expect(visible).not.toContain('heading');
    for (const target of ['[[utilize]]', '[[utilize#heading]]', '[[utilize|our reference]]', '![[utilize]]', '![[Target|utilize]]']) {
        const from = source.indexOf(target), to = from + target.length;
        expect(projection.units.filter(unit => unit.from >= from && unit.to <= to && !unit.hidden).map(unit => unit.char).join('')).toBe(target.includes('our reference') ? 'our reference' : '');
    }
});
