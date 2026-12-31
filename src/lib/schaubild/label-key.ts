// What is left of a label when case, blanks, hyphens and punctuation don't count. A slide breaks
// "Welt-Sichten" where another one has room for "Weltsichten".
export function labelKey(words: string): string {
	return words.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
}
