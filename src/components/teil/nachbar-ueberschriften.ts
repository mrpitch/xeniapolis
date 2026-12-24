import type { BaumTeil } from '@/components/teil/baum-teile'

interface UeberschriftZiel {
	readonly url: string
	readonly title: string
	// The ID of the H2, if it is on the page the reader is at.
	readonly ueberschriftId?: string
}

interface NachbarUeberschriften {
	readonly currentTitle: string
	readonly previous?: UeberschriftZiel
	readonly next?: UeberschriftZiel
}

interface Lesestelle {
	readonly teile: readonly BaumTeil[]
	readonly currentTeilId: string
	// The Teile before and after it. A Teil outside the order of its Werk has none.
	readonly previousTeilId?: string
	readonly nextTeilId?: string
	// The H2 or H3 the reader is at.
	readonly currentUeberschriftId?: string
}

// What the sticky bar of the Leseseite names: the H2 the reader is at, and the ones
// before and after it, across the Teile. An H3 counts as its H2. A Teil without
// chapters is one step of its own, named by its title.
function nachbarUeberschriften({
	teile,
	currentTeilId,
	previousTeilId,
	nextTeilId,
	currentUeberschriftId,
}: Lesestelle): NachbarUeberschriften {
	const teil = teile.find(({ id }) => id === currentTeilId)
	const ueberschriften = teil?.ueberschriften ?? []
	const index = ueberschriften.findIndex(
		({ id, unterueberschriften }) =>
			id === currentUeberschriftId ||
			unterueberschriften.some((item) => item.id === currentUeberschriftId),
	)

	function inTeil(position: number): UeberschriftZiel | undefined {
		const ueberschrift = ueberschriften[position]
		if (!teil || !ueberschrift) return undefined
		const { id, title } = ueberschrift
		return { url: `${teil.url}#${id}`, title, ueberschriftId: id }
	}

	function inNachbarTeil(id: string | undefined, end: 'first' | 'last') {
		const nachbar = id === undefined ? undefined : teile.find((item) => item.id === id)
		if (!nachbar) return undefined
		const ueberschrift = nachbar.ueberschriften.at(end === 'first' ? 0 : -1)
		if (!ueberschrift) return { url: nachbar.url, title: nachbar.title }
		return { url: `${nachbar.url}#${ueberschrift.id}`, title: ueberschrift.title }
	}

	return {
		currentTitle: ueberschriften[index]?.title ?? teil?.title ?? '',
		previous: inTeil(index - 1) ?? inNachbarTeil(previousTeilId, 'last'),
		next: inTeil(index + 1) ?? inNachbarTeil(nextTeilId, 'first'),
	}
}

export { nachbarUeberschriften, type UeberschriftZiel }
