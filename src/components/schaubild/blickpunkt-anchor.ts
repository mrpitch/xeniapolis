// The fragment of an address that opens a Schaubild at a Blickpunkt, counted from 1.
function blickpunktAnchor(nummer: number): string {
	return `blickpunkt-${nummer}`
}

// The Blickpunkt that `location.hash` names; undefined for any other fragment.
function blickpunktOfHash(hash: string): number | undefined {
	const digits = /^#blickpunkt-(\d+)$/.exec(hash)?.[1]
	return digits === undefined ? undefined : Number(digits)
}

export { blickpunktAnchor, blickpunktOfHash }
