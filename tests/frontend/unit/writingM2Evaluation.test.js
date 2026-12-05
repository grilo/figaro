import { detokenize, parseM2, scoreSentence, summarizeScores } from '../../../scripts/writing-m2-evaluation.mjs';

const m2 = [
    'S I have two brother and I do n\'t like " loud " music .',
    'A 3 4|||R:NOUN:NUM|||brothers|||REQUIRED|||-NONE-|||0',
    'A 8 8|||M:ADV|||really|||REQUIRED|||-NONE-|||0',
    'A 3 4|||R:NOUN:NUM|||siblings|||REQUIRED|||-NONE-|||1',
    '',
    'S She is fine .',
    'A -1 -1|||noop|||-NONE-|||REQUIRED|||-NONE-|||0',
    '',
].join('\n');

test('M2 sentences keep the first annotator\'s edits and regain ordinary spacing', () => {
    const [first, second] = parseM2(m2);
    expect(first.edits).toEqual([{ start: 3, end: 4, type: 'R:NOUN:NUM', correction: 'brothers' }, { start: 8, end: 8, type: 'M:ADV', correction: 'really' }]);
    expect(second.edits).toEqual([]);
    const { text, starts, ends } = detokenize(first.tokens);
    expect(text).toBe('I have two brother and I don\'t like "loud" music.');
    expect(text.slice(starts[3], ends[3])).toBe('brother');
    expect(detokenize(['(', 'see', 'it', ')', ',', 'she', '’s', 'here']).text).toBe('(see it), she’s here');
});

test('a finding counts for the edit it overlaps and agrees when a replacement gives the annotator\'s sentence', () => {
    const [first, second] = parseM2(m2);
    const at = detokenize(first.tokens).text.indexOf('brother');
    const scored = scoreSentence(first, [
        { rule: 'QuantityPlural', from: at, to: at + 7, replacements: ['brotheres', 'brothers'] },
        { rule: 'Elsewhere', from: 0, to: 1, replacements: ['We'] },
    ]);
    expect(scored.findings).toEqual([{ rule: 'QuantityPlural', type: 'R:NOUN:NUM', agrees: true }, { rule: 'Elsewhere', type: '', agrees: false }]);
    expect(scored.edits.map(edit => [edit.type, edit.detected, edit.corrected])).toEqual([['R:NOUN:NUM', true, true], ['M:ADV', false, false]]);
    // An insertion is found by a finding that touches the place it belongs.
    const like = detokenize(first.tokens).text.indexOf('like');
    const inserted = scoreSentence(first, [{ rule: 'MissingWord', from: like, to: like + 4, replacements: ['really like'] }]);
    expect([inserted.edits[1].detected, inserted.edits[1].corrected]).toEqual([true, true]);
    const summary = summarizeScores([scored, scoreSentence(second, [{ rule: 'Elsewhere', from: 0, to: 3, replacements: [] }])]);
    expect(summary).toMatchObject({ sentences: 2, errorFree: 1, findingsInErrorFree: 1,
        types: { 'R:NOUN:NUM': { edits: 1, detected: 1, corrected: 1 }, 'M:ADV': { edits: 1, detected: 0, corrected: 0 } },
        rules: { QuantityPlural: { findings: 1, onEdit: 1, agrees: 1 }, Elsewhere: { findings: 2, onEdit: 0, agrees: 0 } } });
});
