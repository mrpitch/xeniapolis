// The `data-pagefind-meta` value a page's <main> carries: the type label every
// Treffer shows as its Badge, plus the optional place (the Viertel's title)
// shown as its meta line. Pagefind splits the value on commas, so a comma in
// either value would cut it short.
export function pagefindMeta(type: string, place?: string): string {
	return place ? `type:${type}, place:${place}` : `type:${type}`
}
