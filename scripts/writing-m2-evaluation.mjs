// Pure scoring for scripts/evaluate-writing-m2.mjs: read M2-annotated learner
// sentences, restore ordinary spacing, and compare grammar findings with the
// annotators' edits. No file, process or engine access happens here.

const closesWithoutSpace = /^(?:[,.!?;:%)\]}]|n['’]t|['’](?:s|m|re|ve|ll|d)|''|”)$/u;
const opensWithoutSpace = /^(?:[([{$£€]|``|“)$/u;

/** M2 text → sentences with the first annotator's edits as token ranges. */
export function parseM2(text) {
    const sentences = [];
    let current = null;
    for (const line of text.split('\n')) {
        if (line.startsWith('S ')) { current = { tokens: line.slice(2).split(' '), edits: [] }; sentences.push(current); continue; }
        if (!line.startsWith('A ') || !current) continue;
        const [span, type, correction, , , annotator] = line.slice(2).split('|||');
        const [start, end] = span.split(' ').map(Number);
        if (type === 'noop' || type === 'UNK' || annotator !== '0' || !(start >= 0)) continue;
        current.edits.push({ start, end, type, correction: correction === '-NONE-' ? '' : correction });
    }
    return sentences;
}

/** Tokens → text as a writer would space it, with each token's offsets. */
export function detokenize(tokens) {
    let text = '', quoted = false;
    const starts = [], ends = [];
    tokens.forEach((token, index) => {
        let joined = index === 0 || closesWithoutSpace.test(token) || opensWithoutSpace.test(tokens[index - 1]);
        if (token === '"') { if (quoted) joined = true; quoted = !quoted; }
        else if (tokens[index - 1] === '"' && quoted) joined = true;
        if (!joined) text += ' ';
        starts.push(text.length); text += token; ends.push(text.length);
    });
    return { text, starts, ends };
}

const comparable = text => text.toLowerCase().replace(/’/gu, '\'').replace(/\s+/gu, ' ').trim();

/**
 * Compare one sentence's findings ({ rule, from, to, replacements }) with its
 * edits. A finding is on an edit when their ranges overlap, or touch for an
 * edit that only inserts; it agrees when one of its replacements yields the
 * annotator's sentence.
 */
export function scoreSentence(sentence, findings) {
    const { text, starts, ends } = detokenize(sentence.tokens);
    const edits = sentence.edits.map(edit => {
        const from = edit.start < sentence.tokens.length ? starts[edit.start] : text.length;
        const to = edit.end > edit.start ? ends[edit.end - 1] : from;
        const corrected = [...sentence.tokens.slice(0, edit.start), ...(edit.correction ? edit.correction.split(' ') : []), ...sentence.tokens.slice(edit.end)];
        return { type: edit.type, from, to, expected: comparable(detokenize(corrected).text), detected: false, corrected: false };
    });
    const scored = findings.map(finding => {
        const applied = (finding.replacements || []).map(value => comparable(text.slice(0, finding.from) + value + text.slice(finding.to)));
        let on = null, agrees = false;
        for (const edit of edits) {
            const overlaps = edit.to > edit.from ? finding.from < edit.to && finding.to > edit.from : finding.from <= edit.from + 1 && finding.to >= edit.from - 1;
            if (!overlaps) continue;
            edit.detected = true;
            on ||= edit;
            if (applied.includes(edit.expected)) { edit.corrected = true; agrees = true; on = edit; }
        }
        return { rule: finding.rule, type: on?.type || '', agrees };
    });
    return { text, edits, findings: scored };
}

/** Totals by annotated error type and by rule over scored sentences. */
export function summarizeScores(scores) {
    const types = {}, rules = {};
    let errorFree = 0, findingsInErrorFree = 0;
    for (const score of scores) {
        if (!score.edits.length) { errorFree++; findingsInErrorFree += score.findings.length; }
        for (const edit of score.edits) {
            const row = types[edit.type] ||= { edits: 0, detected: 0, corrected: 0 };
            row.edits++; if (edit.detected) row.detected++; if (edit.corrected) row.corrected++;
        }
        for (const finding of score.findings) {
            const row = rules[finding.rule] ||= { findings: 0, onEdit: 0, agrees: 0 };
            row.findings++; if (finding.type) row.onEdit++; if (finding.agrees) row.agrees++;
        }
    }
    return { sentences: scores.length, errorFree, findingsInErrorFree, types, rules };
}
