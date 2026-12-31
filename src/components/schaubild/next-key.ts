// The label a word chooses while `chosen` is the chosen one: its first, then each of the others, and
// none after the last. "(9-13)" names three circles and leads from one to the next.
function nextKey(keys: readonly string[], chosen: string | undefined): string | undefined {
	return keys.at(chosen === undefined ? 0 : keys.indexOf(chosen) + 1)
}

export { nextKey }
