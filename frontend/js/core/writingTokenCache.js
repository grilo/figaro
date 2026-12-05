/** Bounded, analysis-scoped memoization of the package's unchanged word and
 * sentence splitters. Return copies: a rule must never mutate another rule's
 * tokens or sentences. Rules ask again for the same fixed phrases at every
 * word of a long note and for the same paragraph's sentences once per rule, so
 * a hit only relinks one list node and copies the result; it never rebuilds
 * the recency order.
 */
const tokenFields = 'end,normalized,start,text';
// The pinned tokenizer's plain token shape, copied field by field; any other
// shape falls back to a spread, which copies the same own properties.
const plainToken = token => Object.getPrototypeOf(token) === Object.prototype && Object.keys(token).join() === tokenFields
    && Object.getOwnPropertyNames(token).length === 4 && Object.getOwnPropertySymbols(token).length === 0;
const describeTokens = (tokens, text) => ({ value: tokens, normalized: tokens.map(token => token.normalized), plain: tokens.every(plainToken),
    size: text.length * 2 + tokens.reduce((sum, token) => sum + 72 + 2 * (token.text.length + token.normalized.length), 0) });
const describeSentences = (sentences, text) => ({ value: sentences,
    size: text.length * 2 + sentences.reduce((sum, sentence) => sum + 64 + 2 * sentence.text.length, 0) });

export function createWritingTokenCache({ maximumEntries = 4096, maximumWeight = 2 * 1024 * 1024 } = {}) {
    // Both kinds share one bound. The maps find an entry; the list, least
    // recent first, keeps its recency.
    const kinds = { tokens: new Map(), sentences: new Map() };
    let count = 0, weight = 0, oldest = null, newest = null;
    const unlink = entry => {
        if (entry.older) entry.older.newer = entry.newer; else oldest = entry.newer;
        if (entry.newer) entry.newer.older = entry.older; else newest = entry.older;
        entry.older = entry.newer = null;
    };
    const append = entry => {
        entry.older = newest; entry.newer = null;
        if (newest) newest.newer = entry; else oldest = entry;
        newest = entry;
    };
    function entryFor(kind, text, compute, describe) {
        const entries = kinds[kind];
        let entry = entries.get(text);
        if (entry) {
            if (entry !== newest) { unlink(entry); append(entry); }
            return entry;
        }
        entry = { kind, text, older: null, newer: null, ...describe(compute(text), text) };
        if (entry.size <= maximumWeight && maximumEntries > 0) {
            while (oldest && (count >= maximumEntries || weight + entry.size > maximumWeight)) {
                const evicted = oldest;
                unlink(evicted); kinds[evicted.kind].delete(evicted.text); count--; weight -= evicted.size;
            }
            entries.set(text, entry); append(entry); count++; weight += entry.size;
        }
        return entry;
    }
    return {
        clear() { kinds.tokens.clear(); kinds.sentences.clear(); count = weight = 0; oldest = newest = null; },
        tokens(text, tokenize) {
            const entry = entryFor('tokens', text, tokenize, describeTokens), tokens = entry.value, copy = new Array(tokens.length);
            for (let i = 0; i < tokens.length; i++) {
                const token = tokens[i];
                copy[i] = entry.plain ? { end: token.end, normalized: token.normalized, start: token.start, text: token.text } : { ...token };
            }
            return copy;
        },
        /** Equal to `tokens(text, tokenize).map(token => token.normalized)`. */
        normalized(text, tokenize) {
            return entryFor('tokens', text, tokenize, describeTokens).normalized.slice();
        },
        sentences(text, split) {
            return entryFor('sentences', text, split, describeSentences).value.map(sentence => ({ ...sentence }));
        },
    };
}
