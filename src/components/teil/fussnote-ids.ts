// The two places a footnote links between. A heading's anchor has no underscore
// (toc.ts), so neither can be one.
const fussnotenListeId = 'fussnoten_liste'

function fussnoteId(nummer: number): string {
	return `fussnote_${nummer}`
}

function fussnoteZifferId(nummer: number): string {
	return `fussnote_${nummer}_ziffer`
}

export { fussnoteId, fussnotenListeId, fussnoteZifferId }
