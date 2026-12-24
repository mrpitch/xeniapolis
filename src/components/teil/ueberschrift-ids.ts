import type { BaumTeil } from '@/components/teil/baum-teile'

// Every H2 and H3 of a Teil, in the order of the text.
function ueberschriftIds(teile: readonly BaumTeil[], teilId: string): string[] {
	const teil = teile.find(({ id }) => id === teilId)
	return (teil?.ueberschriften ?? []).flatMap(({ id, unterueberschriften }) => [
		id,
		...unterueberschriften.map((item) => item.id),
	])
}

export { ueberschriftIds }
