import { ueberschriftTitel } from '@/components/teil/ueberschrift-titel'
import type { OutlineEintrag, Teil, TocEintrag } from '@/lib/content'

interface BaumUeberschrift extends TocEintrag {
	readonly unterueberschriften: readonly TocEintrag[]
}

// What the tree of the Leseseite shows of one Teil. Plain data: the tree is a
// Client Component and can't read the content graph.
interface BaumTeil {
	readonly id: string
	readonly url: string
	readonly title: string
	readonly number?: string
	readonly isAnhang: boolean
	readonly ueberschriften: readonly BaumUeberschrift[]
}

// Puts each H3 below its H2. An H3 before the first H2 has none, so it stands
// beside the H2: left out, no reader could reach it from the tree.
function groupOutline(outline: readonly OutlineEintrag[]): BaumUeberschrift[] {
	const groups: { entry: OutlineEintrag; unterueberschriften: TocEintrag[] }[] = []
	for (const entry of outline) {
		const parent = groups.at(-1)
		if (entry.level === 3 && parent?.entry.level === 2) {
			parent.unterueberschriften.push({ id: entry.id, title: ueberschriftTitel(entry.title) })
		} else {
			groups.push({ entry, unterueberschriften: [] })
		}
	}
	return groups.map(({ entry, unterueberschriften }) => ({
		id: entry.id,
		title: ueberschriftTitel(entry.title),
		unterueberschriften,
	}))
}

// Only the current Teil can show an H3, so the others leave theirs out: a Werk
// has hundreds, and every page of it would carry them all.
function toBaumTeile(teile: readonly Teil[], currentTeilId: string): BaumTeil[] {
	return teile.map((teil) => ({
		id: teil.id,
		url: teil.url,
		title: teil.title,
		number: teil.number,
		isAnhang: teil.rolle === 'anhang',
		ueberschriften: groupOutline(teil.outline).map((ueberschrift) =>
			teil.id === currentTeilId ? ueberschrift : { ...ueberschrift, unterueberschriften: [] },
		),
	}))
}

export { type BaumTeil, type BaumUeberschrift, toBaumTeile }
