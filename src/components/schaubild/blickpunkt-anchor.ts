// The fragment of an address that opens a Schaubild at a Blickpunkt, counted from 1.
function blickpunktAnchor(nummer: number): string {
	return `blickpunkt-${nummer}`
}

// The Blickpunkt that `location.hash` names, alone or beside a chosen label (issue #371);
// undefined for any other fragment.
function blickpunktOfHash(hash: string): number | undefined {
	const parts = hash.slice(1).split('&')
	const digits = parts.map((part) => /^blickpunkt-(\d+)$/.exec(part)?.[1]).find(Boolean)
	return digits === undefined ? undefined : Number(digits)
}

export { blickpunktAnchor, blickpunktOfHash }
