// The `data-pagefind-meta` value a page's <main> carries: the type label every
// Treffer shows as its Badge, plus the optional place (the Viertel's title)
// shown as its meta line. Pagefind splits the value on commas and has no
// escape, so a comma inside a value becomes a space instead of cutting it off.
function cleanValue(value: string): string {
	return value.replace(/\s*,\s*/g, ' ')
}

export function pagefindMeta(type: string, place?: string): string {
	return place ? `type:${cleanValue(type)}, place:${cleanValue(place)}` : `type:${cleanValue(type)}`
}

// Pagefind's JS API hands a page that sets both keys back as one string in
// `meta.type` (`Abschnitt, place:Wertschöpfung`) with `meta.place` undefined.
// Splits it again so the badge and meta line (and the option's accessible
// name) read the type and the place apart.
export function parsePagefindMeta(
	type: string | undefined,
	place: string | undefined,
): { type: string | undefined; place: string | undefined } {
	if (place !== undefined || type === undefined) return { type, place }
	const separator = ', place:'
	const at = type.indexOf(separator)
	if (at === -1) return { type, place }
	return { type: type.slice(0, at), place: type.slice(at + separator.length) }
}
