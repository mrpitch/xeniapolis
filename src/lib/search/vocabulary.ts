// Query-rewrite vocabulary (issue #283, ADR-0006: "A vocabulary file with
// query rewriting in our UI is the planned fix" for Pagefind's literal,
// prefix-only matching). `rewrite-query.ts` looks up each word of a query
// here, case-insensitively, and adds every other word of a matching group as
// an extra query. Groups are plain arrays of lowercase, interchangeable
// words; a word can belong to more than one group. Order inside a group and
// between groups does not matter.
//
// This file holds what no general rule can derive — see the three kinds of
// group below. What a general rule already covers stays out of here:
// `rewrite-query.ts`'s own ASCII-umlaut/ß rule turns `dass` into `daß` and
// `strasse` into `straße` for every query, without a vocabulary entry.
//
// Typo tolerance (fuzzy matching for a misspelling not listed here) and
// automatic compound splitting (finding any compound of any root) are out of
// scope (#283) — only the fixed pairs below are rewritten.
//
// Calibrate: a query that reaches Pagefind with zero results, after every
// rewrite, is logged to the console in dev builds (search.ts) so a real,
// missed query can turn into a new group here.
export const VOCABULARY: readonly (readonly string[])[] = [
	// Old spelling that adds or changes a letter beyond ä/ö/ü/ß (PRODUCT.md:
	// the original Xenia texts keep their 1996 spelling verbatim).
	['tür', 'thür'],
	['teil', 'theil'],

	// Known misspellings: a word a visitor might type instead of the word the
	// texts actually use.
	['gesellschaft', 'geselschaft'],

	// Compound roots: a fixed list of compounds built on a word, not
	// automatic compound splitting.
	['gesellschaft', 'wissensgesellschaft'],
]
