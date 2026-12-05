// Developer tool: run the production grammar checks over M2-annotated learner
// sentences (the format of the BEA-2019 and CoNLL-2014 corpora) and report
// which annotated errors they find and which findings sit on no annotation.
//
//   node scripts/evaluate-writing-m2.mjs [--output result.json] [--rule ID] file.m2 [file.m2…]
//
// The corpora are licensed separately and are never part of this repository;
// keep them, and results derived from them, outside it.
import { readFile, writeFile } from 'node:fs/promises';
import { openNativeWritingProfile } from './writing-native-profile.mjs';
import { detokenize, parseM2, scoreSentence, summarizeScores } from './writing-m2-evaluation.mjs';

const args = process.argv.slice(2);
const take = flag => { const at = args.indexOf(flag); return at < 0 ? '' : args.splice(at, 2)[1]; };
const output = take('--output'), only = take('--rule');
if (!args.length) throw new Error('Pass one or more .m2 files.');

const sentences = [];
for (const file of args) sentences.push(...parseM2(await readFile(file, 'utf8')));
const found = sentences.map(() => []);
const engine = await openNativeWritingProfile();
try {
    // One sentence per paragraph: no check reads across a blank line.
    for (let at = 0; at < sentences.length; at += 150) {
        const group = sentences.slice(at, at + 150).map(sentence => detokenize(sentence.tokens).text);
        const alerts = Object.values(JSON.parse(await engine.analyze(group.join('\n\n') + '\n'))).flat();
        for (const alert of alerts) {
            const rule = alert.Check.replace('FigaroGrammar.', '');
            const index = (alert.Line - 1) / 2;
            if (!/^(?:FigaroGrammar|Harper)\./u.test(alert.Check) || !Number.isInteger(index) || !group[index] || (only && rule !== only)) continue;
            const points = [...group[index]];
            found[at + index].push({ rule, from: points.slice(0, alert.Span[0] - 1).join('').length, to: points.slice(0, alert.Span[1]).join('').length,
                replacements: alert.Action?.Name === 'replace' ? alert.Action.Params : [] });
        }
    }
} finally { await engine.close(); }

const scores = sentences.map((sentence, index) => scoreSentence(sentence, found[index]));
const summary = summarizeScores(scores);
const share = (part, whole) => whole ? `${(100 * part / whole).toFixed(1)}%` : '-';
const findings = Object.values(summary.rules).reduce((sum, row) => sum + row.findings, 0);
const onEdit = Object.values(summary.rules).reduce((sum, row) => sum + row.onEdit, 0);
console.log(`${summary.sentences} sentences, ${findings} findings, ${onEdit} on an annotated error (${share(onEdit, findings)}), ${summary.findingsInErrorFree} in ${summary.errorFree} sentences without annotations`);
console.log('\nAnnotated error type: edits, found, same correction');
for (const [type, row] of Object.entries(summary.types).sort((a, b) => b[1].edits - a[1].edits).slice(0, 25)) {
    console.log(`  ${type.padEnd(14)} ${String(row.edits).padStart(6)} ${String(row.detected).padStart(5)} ${String(row.corrected).padStart(5)}  ${share(row.detected, row.edits)}`);
}
console.log('\nRule: findings, on an annotated error, same correction');
for (const [rule, row] of Object.entries(summary.rules).sort((a, b) => b[1].findings - a[1].findings).slice(0, 40)) {
    console.log(`  ${rule.padEnd(34)} ${String(row.findings).padStart(5)} ${String(row.onEdit).padStart(5)} ${String(row.agrees).padStart(5)}`);
}
if (output) {
    // Findings on no annotation are the ones to read: a false alarm or an unmarked error.
    const unmatched = scores.flatMap(score => score.findings.filter(finding => !finding.type).map(finding => ({ rule: finding.rule, text: score.text })));
    await writeFile(output, JSON.stringify({ summary, unmatched }, null, 2) + '\n');
}
