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
