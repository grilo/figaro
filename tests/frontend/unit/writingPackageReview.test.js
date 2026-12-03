import { analyzeWriting, analyzeRetext } from '../../../frontend/vendored/writing/runtime.js';
import { resolveWritingFindings, valeWritingObservations } from '../../../frontend/js/core/writingAnalysisModel.js';
import { createWritingDecision } from '../../../frontend/js/core/writingDecisionsModel.js';
import { inclusiveAdvisoryRules } from '../../../frontend/js/core/writingPackagePolicy.js';
import { writingSuggestionExamples } from '../../../frontend/js/core/writingSuggestionModel.js';
import { readFileSync, readdirSync } from 'node:fs';
import valeFixtures from '../../fixtures/writing-package-review.json';
import inclusiveFixtures from '../../fixtures/writing-inclusive-review.json';
import inventory from '../../fixtures/writing-package-inventory.json';
const visible = result => result.groups.flatMap(g => g.findings);
const resolve = (source, data, lenses, decisions = []) => resolveWritingFindings({ source, ...data, preferences: { language: 'en-US', lenses }, decisions });

test.each(Object.keys(inventory))('package review accounts for every pinned %s rule and matches the bundled selection', name => {
    const { included, excluded } = inventory[name];
    const docs = readFileSync('docs/WRITING_PACKAGE_REVIEW.md', 'utf8').split(`### ${name}\n`)[1].split(/\n##/u)[0];
    // Each list is one wrapped Markdown line item; read it up to the next item or blank line.
    const ruleList = prefix => [...docs.split(prefix)[1].split(/\n(?:\s*\n|\s*[-*] )/u)[0].matchAll(/`([^`]+)`/gu)].map(match => match[1]);
    expect(ruleList('Included (')).toEqual(included);
    expect(ruleList('Excluded (')).toEqual(excluded);
    expect(new Set([...included, ...excluded]).size).toBe(included.length + excluded.length);
    const files = readdirSync(`internal/writing/styles/${name}`).filter(f => f.endsWith('.yml')).map(f => f.slice(0, -4)).sort();
    expect(files).toEqual(included);
});

test('Microsoft sentence-length anchors cannot create word-only or protected-content readability advice', () => {
    const prose = 'Before we publish the final report, we need to review the examples with the team, check every figure against the source material, explain the remaining limitations to our readers, and decide which recommendations should appear in the introduction.';
    for (const source of [`# ${prose}`, prose.replace('final report', '`final report`')]) {
        const { projection } = analyzeRetext(source);
        const from = projection.text.indexOf('Before');
        const output = { 'stdin.txt': [{ Check: 'Microsoft.SentenceLength', Line: 1, Span: [from + 1, from + 6], Match: 'Before' }] };
        expect(valeWritingObservations(output, projection)).toEqual([]);
    }
    const { projection } = analyzeRetext(prose);
    const output = { 'stdin.txt': [{ Check: 'Microsoft.SentenceLength', Line: 1, Span: [1, 6], Match: 'invented' }] };
    expect(resolve(prose, { projection, observations: valeWritingObservations(output, projection) }, ['readability']).rejected).toBe(1);
});

test.each(valeFixtures)('restored $rule remains independently available in $lens with safe advice', ({ rule, source, actual, nativeActual = actual, lens, kind }) => {
    const data = analyzeRetext(source), from = data.projection.text.indexOf(nativeActual);
    expect(from).toBeGreaterThanOrEqual(0);
    const alerts = { 'stdin.txt': [{ Check: rule, Line: 1, Match: nativeActual, Span: [Array.from(data.projection.text.slice(0, from)).length + 1, Array.from(data.projection.text.slice(0, from + nativeActual.length)).length] }] };
    const input = { projection: data.projection, observations: valeWritingObservations(alerts, data.projection) };
    const result = resolve(source, input, [lens]);
    if (rule === 'Microsoft.Adverbs') {
        // One manner adverb is ordinary writing; modifiers are reviewed where several cluster.
        expect(visible(result)).toEqual([]);
        expect(result.findings[0]).toMatchObject({ kind, sourceText: actual, suppressed: 'Single modifier; reviewed where several cluster' });
        return;
    }
    const [finding] = visible(result);
    // “in order to” has a reviewed replacement whichever package reports it.
    const fixes = rule === 'Microsoft.Wordiness' ? [expect.objectContaining({ expected: 'in order to', replacement: 'to' })] : [];
    expect(finding).toMatchObject({ kind, lens, sourceText: actual, fixes });
    expect(writingSuggestionExamples(finding).length).toBeGreaterThan(0);
    expect(visible(resolve(source, input, ['spelling']))).toEqual([]);
});

test('same phrase merges across Plain and Formulaic while fixes come only from enabled lenses', async () => {
    const source = 'We left in order to catch the train.', data = await analyzeWriting(source);
    const [formulaic] = visible(resolve(source, data, ['formulaic']));
    const [plain] = visible(resolve(source, data, ['plain']));
    const combined = visible(resolve(source, data, ['plain', 'formulaic']));
    expect(combined).toHaveLength(1);
    expect(formulaic).toMatchObject({ id: plain.id, lens: 'formulaic', lenses: ['plain', 'formulaic'], fixes: [] });
    expect(plain.fixes.map(f => f.replacement)).toEqual(['to']);
    expect(combined[0].fixes).toEqual(plain.fixes);
    expect(combined[0].sources.map(s => s.rule)).toEqual(['retext-simplify', 'slopless/wordiness']);
    const saved = JSON.parse(JSON.stringify([createWritingDecision(formulaic, source, 'en-US', 'occurrence', 'shared')]));
    for (const lenses of [['plain'], ['formulaic'], ['plain', 'formulaic']]) expect(visible(resolve(source, data, lenses, saved))).toEqual([]);
    expect(visible(resolve(source, data, ['plain', 'formulaic']))).toHaveLength(1);
});

test('independent Formulaic cliché evidence merges the same concern from Vale without requiring Plain', async () => {
    const source = 'We need to get the ball rolling.', data = await analyzeWriting(source);
    const raw = data.observations.find(r => r.rule === 'slopless/corporate-speak');
    data.observations.push({ ...raw, engine: 'vale', package: 'proselint', rule: 'proselint.CorporateSpeak' });
    for (const lenses of [['plain'], ['formulaic'], ['plain', 'formulaic']]) {
        const found = visible(resolve(source, data, lenses));
        expect(found).toHaveLength(1); expect(found[0].sources).toHaveLength(2);
    }
});

test('Plain language preserves familiar technical wording while retaining useful phrase advice', () => {
    const source = 'The request contains a body and a response code. We act with respect to holidays.', data = analyzeRetext(source);
    const findings = visible(resolve(source, data, ['plain']));
    expect(findings.map(f => f.actual)).toEqual(['with respect to']);
    for (const finding of findings) {
        // The package's alternatives are named for manual editing, never offered as an edit.
        expect(finding.fixes).toEqual([]);
        expect(finding.alternatives).toEqual(['about', 'on']);
        expect(finding.message).toBe('Consider “about” or “on” if it preserves your meaning. The surrounding words may need to change, so no automatic replacement is offered.');
        expect(writingSuggestionExamples(finding)).toEqual([
            { label: 'Possible wording', before: 'with respect to', after: 'about' }, { label: 'Possible wording', before: 'with respect to', after: 'on' }]);
    }
});

test('word frequency identifies each repeated word independently and keeps Ignore scoped to that concern', async () => {
    const source = 'The plan covers costs. The plan covers dates. The plan covers roles. The plan covers risks. The plan covers tests. The plan covers work.';
    const data = await analyzeWriting(source), found = visible(resolve(source, data, ['formulaic']));
    const frequencies = found.filter(f => f.kind === 'formulaic.word-frequency');
    expect(frequencies.map(f => f.actual)).toEqual(['plan', 'covers']);
    expect(frequencies.every(f => f.message.includes('appears 6 times'))).toBe(true);
    const saved = [createWritingDecision(frequencies[0], source, 'en-US', 'occurrence', 'plan')];
    const after = visible(resolve(source, data, ['formulaic'], saved));
    expect(after.some(f => f.kind === 'formulaic.word-frequency' && f.actual === 'covers')).toBe(true);
    expect(after.some(f => f.kind === 'formulaic.sentence-starts')).toBe(true);
});

test('a nested shorter phrase is covered by the advice on the phrase around it', () => {
    const source = 'We paused at this point in time. Reply in a timely manner.', data = analyzeRetext(source);
    const at = text => data.projection.text.indexOf(text);
    const native = (rule, text) => ({ engine: 'vale', rule, actual: text, from: at(text), to: at(text) + text.length, replacements: [] });
    const input = { projection: data.projection, observations: [...data.observations,
        native('Microsoft.Wordiness', 'at this point in time'), native('proselint.Cliches', 'this point in time')] };
    const result = resolve(source, input, ['plain']);
    // “point in time” and “this point in time” sit inside the reviewed phrase.
    expect(visible(result).map(f => f.actual)).toEqual(['at this point in time', 'in a timely manner']);
    expect(visible(result)[0].fixes.map(fix => fix.replacement)).toEqual(['now', 'at this point']);
    expect(result.findings.filter(f => f.suppressed === 'Covered by advice on the surrounding phrase').map(f => f.actual).sort())
        .toEqual(['point in time', 'this point in time']);
    // With the wider advice ignored, the nested phrase is reviewed on its own.
    const ignored = createWritingDecision(visible(result)[0], source, 'en-US', 'occurrence', 'wide');
    expect(visible(resolve(source, input, ['plain'], [ignored])).map(f => f.actual)).toContain('this point in time');
});

test('a removable phrase and a phrase with no named alternative keep their own advice', () => {
    const source = 'We are in the process of moving.', data = analyzeRetext(source);
    const [finding] = visible(resolve(source, data, ['plain']));
    expect(finding).toMatchObject({ actual: 'in the process of', fixes: [], alternatives: [],
        message: 'Consider removing this phrase if the sentence works without it.' });
    expect(writingSuggestionExamples(finding)[0].label).toBe('Example');
});

test('inclusive review fixtures cover the complete expanded advisory policy', () => {
    expect(inclusiveFixtures.map(f => f.ruleId)).toEqual(inclusiveAdvisoryRules);
});
const readerAssumptionRules = ['basically', 'just', 'of-course', 'everyone-knows', 'straightforward', 'obvious', 'simple', 'easy'];
test.each(inclusiveFixtures)('contextual $ruleId advice appears in its lens without unreviewed replacements', ({ ruleId, phrase }) => {
    const source = `Consider ${phrase} here.`, data = analyzeRetext(source);
    const tone = readerAssumptionRules.includes(ruleId);
    const find = lens => visible(resolve(source, data, [lens])).find(f => f.sources.some(raw => raw.ruleId === ruleId));
    // Reader-assumption tone is Directness advice; roles and expressions stay inclusive.
    expect(find(tone ? 'direct' : 'inclusive')).toMatchObject({ kind: tone ? 'style.reader-assumption' : 'language.inclusive', fixes: [] });
    expect(find(tone ? 'inclusive' : 'direct')).toBeUndefined();
});

const inclusive = source => visible(resolve(source, analyzeRetext(source), ['inclusive']));

test('every gendered occupation is reviewed alike and names a concise alternative without offering an edit', () => {
    const found = inclusive('The fireman, the fisherman, the mailman, the businessman, the weatherman and the foreman met the policemen.');
    expect(found.map(f => [f.actual, f.alternatives])).toEqual([
        ['fireman', ['firefighter']], ['fisherman', ['fisher', 'angler']], ['mailman', ['mail carrier', 'postal worker']],
        ['businessman', ['businessperson']], ['weatherman', ['weather forecaster', 'meteorologist']], ['foreman', ['supervisor']],
        ['policemen', ['police officers']]]);
    expect(found.every(f => f.fixes.length === 0)).toBe(true);
    expect(found[0].message).toBe('This wording may be insensitive or exclusionary in some contexts. Consider “firefighter” if it fits your meaning.');
    expect(writingSuggestionExamples(found[1])).toEqual([
        { label: 'Possible wording', before: 'fisherman', after: 'fisher' }, { label: 'Possible wording', before: 'fisherman', after: 'angler' }]);
    // Folklore, history and idiom are not occupations to rename.
    expect(inclusive('The caveman, the nobleman and the henchman feared the bogeyman.')).toEqual([]);
});

test('only the marked feminine role is reviewed, and a possessive role is not missed', () => {
    expect(inclusive('The waitress and the stewardess spoke to the waiter, the steward, the host and the actor.').map(f => [f.actual, f.alternatives]))
        .toEqual([['waitress', ['server']], ['stewardess', ['flight attendant']]]);
    const source = 'The policeman\'s union met the salesman’s manager and the chairman\'s office.';
    // “chairman” has a reviewed replacement only as a whole word; its possessive stays untouched.
    expect(inclusive(source).map(f => [source.slice(f.from, f.to), f.alternatives, f.fixes])).toEqual([
        ['policeman', ['police officer'], []], ['salesman', ['salesperson'], []]]);
});

test('master and slave are reviewed only as the computing pair in one paragraph', () => {
    expect(inclusive('The master node sends writes and the slaves replicate from it.').map(f => [f.actual, f.alternatives]))
        .toEqual([['master', ['primary', 'main']], ['slaves', ['replicas', 'secondaries']]]);
    expect(inclusive('A master\'s degree is required. He mastered the piano and gave a master class. The master bedroom faces the garden.')).toEqual([]);
    expect(inclusive('The master branch is protected.\n\nThe slave trade was abolished.')).toEqual([]);
});

test('sanity check, handicapped and freshman are reviewed with alternatives, and existing advice gains them', () => {
    expect(inclusive('Run a sanity check for handicapped visitors and each freshman. The job takes forty man-hours on the manned desk.').map(f => [f.actual, f.alternatives]))
        .toEqual([['sanity check', ['check', 'validation']], ['handicapped', ['disabled', 'accessible']], ['freshman', ['first-year student']],
            ['man-hours', ['staff hours', 'hours of work']], ['manned', ['staffed', 'crewed']]]);
});

test('“of course” is reviewed as a reader assumption only in a sentence addressed to the reader', () => {
    const direct = source => visible(resolve(source, analyzeRetext(source), ['direct'])).map(f => f.actual);
    expect(direct('It could of course be argued that the method fails. Of course, there are exceptions.')).toEqual([]);
    expect(direct('You will of course know how to configure the export.')).toEqual(['of course']);
});

test('a native substitution names its replacement as advice until the phrase is reviewed', () => {
    const source = 'We act with regard to holidays and prior to the launch.', data = analyzeRetext(source);
    const alert = (text, replacement) => {
        const from = data.projection.text.indexOf(text);
        return { Check: 'Microsoft.Wordiness', Line: 1, Match: text, Span: [from + 1, from + text.length], Action: { Name: 'replace', Params: [replacement] } };
    };
    const observations = valeWritingObservations({ 'stdin.txt': [alert('with regard to', 'regarding'), alert('prior to', 'before')] }, data.projection);
    const [advice, reviewed] = visible(resolve(source, { projection: data.projection, observations }, ['plain']));
    expect(advice).toMatchObject({ actual: 'with regard to', fixes: [], alternatives: ['regarding'] });
    expect(advice.message).toContain('Consider “regarding” if it preserves your meaning.');
    expect(reviewed).toMatchObject({ actual: 'prior to', alternatives: [] });
    expect(reviewed.fixes.map(fix => fix.replacement)).toEqual(['before']);
});
