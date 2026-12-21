import { VOCABULARY } from './vocabulary'

// Visitors without umlaut keys type the ASCII fallback; the texts always
// carry the real character (ADR-0006). `ss` doubles as the fallback for `ß`
// since German orthography uses both — matching one when the other was
// meant costs nothing here, it just adds a candidate query that finds
// nothing. Applied in this fixed order so a word with more than one of
// these doesn't depend on replacement order.
const ASCII_TO_UMLAUT: readonly (readonly [RegExp, string])[] = [
	[/ae/g, 'ä'],
	[/oe/g, 'ö'],
	[/ue/g, 'ü'],
	[/ss/g, 'ß'],
]

function asciiUmlautVariant(lowerWord: string): string | undefined {
	const variant = ASCII_TO_UMLAUT.reduce(
		(word, [pattern, replacement]) => word.replace(pattern, replacement),
		lowerWord,
	)
	return variant === lowerWord ? undefined : variant
}

function vocabularyVariants(lowerWord: string): readonly string[] {
	const variants = new Set<string>()
	for (const group of VOCABULARY) {
		if (!group.includes(lowerWord)) continue
		for (const member of group) {
			if (member !== lowerWord) variants.add(member)
		}
	}
	return [...variants]
}

function wordVariants(word: string): readonly string[] {
	const lowerWord = word.toLowerCase()
	const variants = new Set(vocabularyVariants(lowerWord))
	const asciiVariant = asciiUmlautVariant(lowerWord)
	if (asciiVariant) variants.add(asciiVariant)
	return [...variants]
}

// Pure (#283): the query plus one rewritten variant per word that has a
// known alternative (vocabulary.ts, plus the ASCII-umlaut/ß rule above),
// each variant substituting that one word and leaving the rest of the query
// as typed. A word with no alternative passes through unchanged. `search()`
// runs every variant against Pagefind and merges the results.
export function rewriteQuery(query: string): readonly string[] {
	const words = query.split(/\s+/).filter(Boolean)
	const queries = new Set<string>([query])
	words.forEach((word, index) => {
		for (const variant of wordVariants(word)) {
			const rewritten = [...words]
			rewritten[index] = variant
			queries.add(rewritten.join(' '))
		}
	})
	return [...queries]
}
