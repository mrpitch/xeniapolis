import type { SceneNode } from '@/lib/content'
import { type KarteiKind, karteiKind } from '@/lib/schaubild'

// The two drawings of a Schaubild (ADR-0009).
type Look = 'kartei' | 'original'

interface Face {
	// The type's size against the author's: the Kartei faces run wider than Calibri.
	scale: number
	regular: string
	bold: string
}

// How a kind of node is drawn.
interface KarteiLook {
	fill?: string
	line?: string
	// The line of a node that has one in the original, for a kind without a line of its own.
	// Without it, a blue form on a blue ground would be gone.
	edge?: string
	// In pixels of the sheet, in place of the author's.
	lineWidth?: number
	words: string
	face: Face
	// The words stand on one line: a code that breaks is no code.
	nowrap?: boolean
}

const SANS: Face = {
	scale: 0.86,
	regular: 'font-sans font-normal',
	bold: 'font-sans font-semibold',
}
const MONO: Face = { scale: 0.8, regular: 'font-mono font-normal', bold: 'font-mono font-medium' }
// About as narrow as Calibri. It has one weight (the Weight Rule).
const HEADING: Face = { scale: 1, regular: 'font-heading', bold: 'font-heading' }

const ON_CARD = { fill: 'fill-card', words: 'text-foreground', face: SANS }
const ON_INK = { fill: 'fill-foreground', edge: 'stroke-card', words: 'text-background' }

// Words without a ground can lie on any other node, dark or light, so they bring one along.
const WORDS_WITH_HALO =
	'text-foreground [text-shadow:0_0_2px_var(--background),0_0_2px_var(--background),0_0_3px_var(--background)]'

const LOOKS: Record<KarteiKind, KarteiLook> = {
	// The grid is Petrolschleier. What cuts across it is what the picture states, so that alone is
	// Petrol. The colour rules of the interface don't bind the drawing (kartei-design-system.md).
	bahn: {
		fill: 'fill-secondary',
		edge: 'stroke-card',
		words: 'text-secondary-foreground',
		face: SANS,
	},
	querung: {
		fill: 'fill-primary',
		edge: 'stroke-card',
		words: 'text-primary-foreground',
		face: SANS,
	},
	halt: { ...ON_CARD, line: 'stroke-foreground', face: HEADING },
	feld: { ...ON_CARD, line: 'stroke-border', lineWidth: 0.75 },
	etikett: { ...ON_CARD, line: 'stroke-muted-foreground', lineWidth: 0.75 },
	marke: { ...ON_CARD, line: 'stroke-foreground', face: MONO, nowrap: true },
	akzent: {
		fill: 'fill-chart-4',
		edge: 'stroke-card',
		words: 'text-primary-foreground',
		face: SANS,
	},
	kuerzel: { ...ON_INK, face: MONO, nowrap: true },
	zaehler: { ...ON_CARD, line: 'stroke-foreground', lineWidth: 0.75, face: MONO, nowrap: true },
	pfeil: {
		fill: 'fill-muted-foreground',
		edge: 'stroke-card',
		words: 'text-background',
		face: SANS,
	},
	begriff: { ...ON_CARD, line: 'stroke-foreground', lineWidth: 1.25 },
	// In the dark Darstellung its fill is as dark as that of `bahn`, so the line is always there.
	rahmen: {
		fill: 'fill-border',
		line: 'stroke-muted-foreground',
		words: 'text-foreground',
		face: SANS,
	},
	linie: { line: 'stroke-foreground', words: WORDS_WITH_HALO, face: SANS },
	text: { words: WORDS_WITH_HALO, face: SANS },
	dunkel: { ...ON_INK, face: SANS },
	// Not the line of `etikett`: in the dark Darstellung the two fills are almost the same.
	form: {
		fill: 'fill-muted',
		line: 'stroke-input',
		lineWidth: 0.75,
		words: 'text-foreground',
		face: SANS,
	},
	folie: { ...ON_CARD, line: 'stroke-border', lineWidth: 1 },
	bild: { words: 'text-foreground', face: SANS },
}

function karteiLook(node: SceneNode): KarteiLook {
	return LOOKS[karteiKind(node)]
}

export { type KarteiLook, karteiLook, type Look, LOOKS }
