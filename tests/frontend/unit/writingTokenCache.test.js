import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createWritingTokenCache } from '../../../frontend/js/core/writingTokenCache.js';
const tokenize = jest.fn(text => [{ text, normalized: text.toLowerCase(), start: 0, end: text.length }]);
beforeEach(() => tokenize.mockClear());
test('long-note token cache shares repeated work without exposing mutable tokens or stale offsets', () => {
    const cache = createWritingTokenCache();
    const first = cache.tokens('Word', tokenize); first[0].start = 99; first.push({});
    expect(cache.tokens('Word', tokenize)).toEqual([{ text: 'Word', normalized: 'word', start: 0, end: 4 }]);
    expect(tokenize).toHaveBeenCalledTimes(1);
    cache.tokens('word', tokenize); expect(tokenize).toHaveBeenCalledTimes(2);
    cache.clear(); cache.tokens('Word', tokenize); expect(tokenize).toHaveBeenCalledTimes(3);
});
test('long-note token cache copies tokenizer shape exactly, including unexpected fields', () => {
    const cache = createWritingTokenCache();
    const plain = text => [{ end: text.length, normalized: text.toLowerCase(), start: 0, text }];
    const copy = cache.tokens('Word', plain)[0];
    expect(Object.keys(copy)).toEqual(['end', 'normalized', 'start', 'text']);
    expect(Object.getPrototypeOf(copy)).toBe(Object.prototype);
    const extra = cache.tokens('Other', text => [{ end: 5, normalized: 'other', start: 0, text, tag: 'x' }]);
    expect(extra).toEqual([{ end: 5, normalized: 'other', start: 0, text: 'Other', tag: 'x' }]);
});
test('phrase words come from the same bounded entry and stay independent', () => {
    const cache = createWritingTokenCache();
    const words = cache.normalized('Word', tokenize); words.push('extra');
    expect(cache.normalized('Word', tokenize)).toEqual(['word']);
    expect(cache.tokens('Word', tokenize).map(token => token.normalized)).toEqual(['word']);
    expect(tokenize).toHaveBeenCalledTimes(1);
});
test('a repeated lookup relinks recency without rewriting the map or re-tokenizing', () => {
    // Phrase rules ask for the same fixed phrases at every word of a long note.
    // A hit must stay O(1): no Map delete/insert per lookup, as the former LRU did.
    const cache = createWritingTokenCache({ maximumEntries: 2 });
    cache.tokens('A', tokenize); cache.tokens('B', tokenize);
    const set = jest.spyOn(Map.prototype, 'set'), remove = jest.spyOn(Map.prototype, 'delete');
    let writes;
    try {
        for (let i = 0; i < 100; i++) { cache.tokens('A', tokenize); cache.normalized('B', tokenize); }
        writes = set.mock.calls.length + remove.mock.calls.length;
    } finally { set.mockRestore(); remove.mockRestore(); }
    expect(writes).toBe(0);
    expect(tokenize).toHaveBeenCalledTimes(2);
    // Recency still follows use: A was used before B, so C evicts A.
    cache.tokens('C', tokenize); cache.tokens('B', tokenize); expect(tokenize).toHaveBeenCalledTimes(3);
    cache.tokens('A', tokenize); expect(tokenize).toHaveBeenCalledTimes(4);
});
test('paragraph sentences are split once per text, copied, and share the bound with tokens', () => {
    const split = jest.fn(text => [{ end: text.length, start: 0, text }]);
    const cache = createWritingTokenCache({ maximumEntries: 2 });
    const first = cache.sentences('One.', split); first[0].start = 9; first.push({});
    expect(cache.sentences('One.', split)).toEqual([{ end: 4, start: 0, text: 'One.' }]);
    expect(split).toHaveBeenCalledTimes(1);
    // The same text is a separate entry for each splitter.
    expect(cache.tokens('One.', tokenize)).toEqual([{ text: 'One.', normalized: 'one.', start: 0, end: 4 }]);
    cache.tokens('Two', tokenize); cache.sentences('One.', split); expect(split).toHaveBeenCalledTimes(2);
    cache.clear(); cache.sentences('One.', split); expect(split).toHaveBeenCalledTimes(3);
});
test('the vendored Slopless splitters read the bounded cache', () => {
    // scripts/vendor-writing.mjs rewrites these seams; the comparison with the
    // unpatched packages lives in scripts/verify-writing-performance.mjs.
    const bundle = readFileSync(path.resolve('frontend/vendored/writing/runtime.js'), 'utf8');
    expect(bundle).toMatch(/function phraseTokens\(phrase\) \{\s*return normalizedWordTokens\(phrase\);\s*\}/u);
    expect(bundle).toMatch(/function normalizedWordTokens\(\w+\) \{\s*return writingSloplessCache\.normalized\(\w+, uncachedWordTokens\);/u);
    expect(bundle).toMatch(/function splitSentences\(\w+\) \{\s*return writingSloplessCache\.sentences\(\w+, uncachedSplitSentences\);/u);
});
test('long-note token cache evicts least recent entries and does not retain oversized input', () => {
    const cache = createWritingTokenCache({ maximumEntries: 2, maximumWeight: 200 });
    cache.tokens('A', tokenize); cache.tokens('B', tokenize); cache.tokens('A', tokenize); cache.tokens('C', tokenize);
    cache.tokens('B', tokenize); expect(tokenize).toHaveBeenCalledTimes(4);
    const long = 'x'.repeat(200); cache.tokens(long, tokenize); cache.tokens(long, tokenize);
    expect(tokenize).toHaveBeenCalledTimes(6);
});
