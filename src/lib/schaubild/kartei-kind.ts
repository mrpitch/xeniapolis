import type { SceneNode } from '@/lib/content'

import { labelKey } from './label-key'

// What a node of a scene is in the Kartei drawing (ADR-0009, issue #361). The author tells
// kinds of shapes apart by their colour; each kind keeps a look of its own (kartei-look.ts).
type KarteiKind =
	// The yellow roads: along the grid, where they have no words, and slanted across it.
	| 'bahn'
	| 'querung'
	// A stop on the way.
	| 'halt'
	// A large pale area, and a small pale label.
	| 'feld'
	| 'etikett'
	// A circle with a number or a letter.
	| 'marke'
	// The blue forms.
	| 'akzent'
	// A green tag with a code of two characters.
	| 'kuerzel'
	// A white counter.
	| 'zaehler'
	| 'pfeil'
	// A box in a loud colour with a term in it.
	| 'begriff'
	// A hollow frame around something.
	| 'rahmen'
	// Only a line or an outline, with no ground of its own, and only words.
	| 'linie'
	| 'text'
	| 'dunkel'
	// Any other form.
	| 'form'
	| 'folie'
	| 'bild'

type ShapeNode = Extract<SceneNode, { kind: 'shape' }>

// The stops on the middle axis of the "Zukunfts-Querung", as the Werk names them.
const HALTE = new Set([
	'aufbruch',
	'satori',
	'4hypothesen',
	'agora',
	'großerbasar',
	'kursvitafutur20',
])

// The size from which a pale form is an area, in square pixels of its own slide.
const MIN_FELD_AREA = 6000

// The lines of a form that have words, as the author broke them.
function linesOf({ text }: ShapeNode): string[] {
	const paragraphs = text?.paragraphs.map(({ runs }) => runs.map((run) => run.text).join('')) ?? []
	return paragraphs
		.flatMap((paragraph) => paragraph.split('\n'))
		.map((line) => line.replace(/\s+/g, ' ').trim())
		.filter((line) => line !== '')
}

// The words of a form on one line, '' for one that has only blanks.
function wordsOf(node: ShapeNode): string {
	return linesOf(node).join(' ')
}

// Hue in degrees, saturation and lightness from 0 to 1.
function toHsl(color: string): { hue: number; saturation: number; lightness: number } {
	const [red, green, blue] = [1, 3, 5].map(
		(start) => Number.parseInt(color.slice(start, start + 2), 16) / 255,
	)
	const max = Math.max(red, green, blue)
	const min = Math.min(red, green, blue)
	const lightness = (max + min) / 2
	const delta = max - min
	if (delta === 0) return { hue: 0, saturation: 0, lightness }
	const saturation = delta / (1 - Math.abs(2 * lightness - 1))
	let sector = (red - green) / delta + 4
	if (max === red) sector = (green - blue) / delta
	else if (max === green) sector = (blue - red) / delta + 2
	return { hue: (sector * 60 + 360) % 360, saturation, lightness }
}

function shapeKind(node: ShapeNode): KarteiKind {
	const { shape, fill, rotation, width, height, scale } = node
	const words = wordsOf(node)
	if (shape === 'frame') return 'rahmen'
	if (HALTE.has(labelKey(words))) return 'halt'
	if (shape === 'ellipse' && /^(\d{1,2}|[A-L])$/.test(words)) return 'marke'
	if (!fill) return words && !node.line ? 'text' : 'linie'

	const { hue, saturation, lightness } = toHsl(fill)
	if (hue >= 40 && hue <= 70 && saturation > 0.6 && lightness < 0.8) {
		if (Math.abs(rotation % 90) > 1) return 'querung'
		return words ? 'begriff' : 'bahn'
	}
	const isPale = lightness > 0.8
	if (isPale && width * height > MIN_FELD_AREA * scale * scale) return 'feld'
	if (!words && shape.endsWith('Arrow')) return 'pfeil'
	if (shape === 'roundRect' && /^[a-z0-9]{2}$/i.test(words) && hue > 70 && hue < 110) {
		return 'kuerzel'
	}
	if (shape === 'roundRect' && lightness > 0.95 && words && words.length <= 3) return 'zaehler'
	if (isPale) return 'etikett'
	if (hue >= 190 && hue <= 260 && saturation > 0.25) return 'akzent'
	if (words && saturation > 0.45 && lightness > 0.25) return 'begriff'
	return lightness < 0.15 ? 'dunkel' : 'form'
}

// The kind of a node, from nothing but the node itself.
function karteiKind(node: SceneNode): KarteiKind {
	switch (node.kind) {
		case 'connector':
			return 'linie'
		case 'image':
			return 'bild'
		case 'frame':
			return 'folie'
		case 'shape':
			return shapeKind(node)
	}
}

// The order of the legend: the ways and the stops, then the forms, then what is no form.
const KARTEI_KINDS = Object.keys({
	bahn: true,
	querung: true,
	halt: true,
	marke: true,
	pfeil: true,
	linie: true,
	text: true,
	feld: true,
	rahmen: true,
	begriff: true,
	etikett: true,
	kuerzel: true,
	zaehler: true,
	akzent: true,
	dunkel: true,
	form: true,
	folie: true,
	bild: true,
} satisfies Record<KarteiKind, true>) as KarteiKind[]

// The kinds that occur among these nodes.
function kindsIn(nodes: readonly SceneNode[]): KarteiKind[] {
	const occurring = new Set(nodes.map(karteiKind))
	return KARTEI_KINDS.filter((kind) => occurring.has(kind))
}

// Whether a node comes forward with a kind. An embedded slide is what lies on it, so its nodes
// come with it: alone, it would be an empty card.
function isOfKind(node: SceneNode, kind: KarteiKind): boolean {
	return karteiKind(node) === kind || (kind === 'folie' && node.parent !== undefined)
}

export { isOfKind, KARTEI_KINDS, type KarteiKind, karteiKind, kindsIn, linesOf, wordsOf }
