// An average silent-reading speed in German, for turning a body's length
// into a rough "ca. {n} Min." figure (issue #29).
const WORDS_PER_MINUTE = 200

// A length in words as minutes, rounded up, with a floor of one minute so even
// a very short body reads as "ca. 1 Min." rather than "ca. 0 Min.".
export function readingTimeOf(wordCount: number): number {
	return Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE))
}

// A document's reading time, from everything its body separates by spaces.
export function computeReadingTime(body: string): number {
	return readingTimeOf(body.trim().split(/\s+/).filter(Boolean).length)
}

// A Rundgang's duration (issue #32): the sum of its Stationen's reading
// times, never a value of its own.
export function sumReadingTime(items: readonly { readonly readingTimeMinutes: number }[]): number {
	return items.reduce((total, item) => total + item.readingTimeMinutes, 0)
}
