// The fragment of an address that arrives on a Schaubild at a label (issue #367), as
// `location.hash` has it after the "#": the browser escapes the same letters. No element has it as
// its ID, because the label is drawn in a picture; the stage reads it.
export function verweisAnchor(key: string): string {
	return encodeURIComponent(`verweis-${key}`)
}
