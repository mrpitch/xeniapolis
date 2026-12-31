import { z } from 'zod'

import { KARTEI_KINDS, type KarteiKind, karteiKind, wordsOf } from '@/lib/schaubild'

import { ContentValidationError } from './errors'
import type { LoadedLesegang } from './loader'
import { cutQuotes } from './quotes'
import type { Scene, SceneNode } from './scene'
import { stelleOf } from './stelle'
import type { Blickpunkt, Lesegang, SheetBox } from './types'

// The contract of a Lesegang (issue #368, content-layer.md, "The Lesegang"): how to read
// one Schaubild, and its Blickpunkte in the order of the text. What a Blickpunkt shows is
// written as selectors, data that the build checks against the scene.

const textSchema = z.string().trim().min(1)

// One value or a list of them.
function oneOrMore<Schema extends z.ZodType>(schema: Schema) {
	return z.union([schema.transform((value) => [value]), z.array(schema).min(1)]).optional()
}

const criteriaShape = {
	// The whole label of a node, as one line.
	label: oneOrMore(textSchema),
	kind: oneOrMore(z.enum(KARTEI_KINDS)),
	// A part of the sheet: the middle of the node lies in it.
	region: z
		.strictObject({
			x: z.number(),
			y: z.number(),
			width: z.number().positive(),
			height: z.number().positive(),
		})
		.optional(),
}

const NO_CRITERION = { message: 'expected a label, a kind or a region' }

function hasCriterion({ label, kind, region }: Criteria): boolean {
	return label !== undefined || kind !== undefined || region !== undefined
}

const selectorSchema = z
	.strictObject({
		...criteriaShape,
		// What the selector leaves out of the nodes it names.
		without: z.strictObject(criteriaShape).refine(hasCriterion, NO_CRITERION).optional(),
	})
	.refine(hasCriterion, NO_CRITERION)

const selectionSchema = z.array(selectorSchema).min(1).optional()

const blickpunktSchema = z.strictObject({
	title: textSchema,
	// Written for the site, never the author's text.
	lesehilfe: textSchema,
	// The first words of the sentence of the Werk it starts at.
	opening: textSchema,
	// What is drawn at all; everything without it.
	drawn: selectionSchema,
	// What stands out; without it nothing steps back.
	emphasised: selectionSchema,
	// What the view frames; the whole sheet without it.
	framed: selectionSchema,
	// What its mark sits at, the top left corner; what is framed without it.
	mark: selectionSchema,
})

export const lesegangSchema = z.strictObject({
	// How to read this picture, written for the site too.
	introduction: textSchema,
	blickpunkte: z.array(blickpunktSchema).min(1),
})

export type LesegangData = z.infer<typeof lesegangSchema>
type Selector = z.infer<typeof selectorSchema>

interface Criteria {
	readonly label?: readonly string[]
	readonly kind?: readonly KarteiKind[]
	readonly region?: SheetBox
}

const SELECTIONS = ['drawn', 'emphasised', 'framed', 'mark'] as const

function isInRegion({ x, y, width, height }: SceneNode, region: SheetBox): boolean {
	const middleX = x + width / 2
	const middleY = y + height / 2
	return (
		middleX >= region.x &&
		middleX <= region.x + region.width &&
		middleY >= region.y &&
		middleY <= region.y + region.height
	)
}

function hasLabel(node: SceneNode, labels: readonly string[]): boolean {
	return node.kind === 'shape' && labels.includes(wordsOf(node))
}

// Whether a node is all that the criteria ask for.
function meets(node: SceneNode, { label, kind, region }: Criteria): boolean {
	return (
		(!label || hasLabel(node, label)) &&
		(!kind || kind.includes(karteiKind(node))) &&
		(!region || isInRegion(node, region))
	)
}

function isSelected(node: SceneNode, { without, ...criteria }: Selector): boolean {
	return meets(node, criteria) && !(without && meets(node, without))
}

// The nodes that lie on the sheet itself, not on an embedded slide.
function nodesOnSheet(nodes: readonly SceneNode[]): SceneNode[] {
	return nodes.filter(({ parent }) => parent === undefined)
}

// The nodes that at least one of the selectors names, in the order of the scene. An embedded
// slide is one thing: a selector names it as a whole, and what lies on it comes with it.
export function selectNodes(
	nodes: readonly SceneNode[],
	selection: readonly Selector[],
): SceneNode[] {
	const ids = new Set<string>()
	return nodes.filter((node) => {
		const { id, parent } = node
		// A frame is listed before what lies on it (scene.ts).
		const isIn =
			parent === undefined
				? selection.some((selector) => isSelected(node, selector))
				: ids.has(parent)
		if (isIn) ids.add(id)
		return isIn
	})
}

// Why a selector is wrong for a scene: it names something that is not there. Each label and
// kind of a list is checked by itself, or a typing error would hide behind the others.
function selectorProblem(nodes: readonly SceneNode[], selector: Selector): string | undefined {
	const { without, ...criteria } = selector
	const onSheet = nodesOnSheet(nodes)
	for (const given of without ? [criteria, without] : [criteria]) {
		const { label = [], kind = [] } = given
		const missingLabel = label.find(
			(item) => !onSheet.some((node) => meets(node, { ...given, label: [item] })),
		)
		if (missingLabel !== undefined)
			return `the label "${missingLabel}" selects nothing in the scene`
		const missingKind = kind.find(
			(item) => !onSheet.some((node) => meets(node, { ...given, kind: [item] })),
		)
		if (missingKind !== undefined) return `the kind "${missingKind}" selects nothing in the scene`
	}
	if (onSheet.some((node) => isSelected(node, selector))) return undefined
	return 'selects nothing in the scene'
}

// The box around a node as it stands on the sheet, turned.
function turnedBox({ x, y, width, height, rotation }: SceneNode): SheetBox {
	const angle = (rotation * Math.PI) / 180
	const cos = Math.abs(Math.cos(angle))
	const sin = Math.abs(Math.sin(angle))
	const across = width * cos + height * sin
	const down = width * sin + height * cos
	return {
		x: x + (width - across) / 2,
		y: y + (height - down) / 2,
		width: across,
		height: down,
	}
}

// The box around all nodes, cut off at the edge of the sheet and in whole pixels of it.
function boxAround(nodes: readonly SceneNode[], sheet: Scene): SheetBox {
	const boxes = nodes.map(turnedBox)
	function inSheet(value: number, length: number): number {
		return Math.round(Math.min(length, Math.max(0, value)))
	}
	const left = inSheet(Math.min(...boxes.map(({ x }) => x)), sheet.width)
	const top = inSheet(Math.min(...boxes.map(({ y }) => y)), sheet.height)
	const right = inSheet(Math.max(...boxes.map(({ x, width }) => x + width)), sheet.width)
	const bottom = inSheet(Math.max(...boxes.map(({ y, height }) => y + height)), sheet.height)
	return { x: left, y: top, width: right - left, height: bottom - top }
}

// Checks a Lesegang against its scene and the text it reads, and gives each Blickpunkt its
// sentences, their place in the Werk and the nodes its selectors name. `text` is the Teil the Schaubild lies in.
export function resolveLesegang(
	{ file, introduction, blickpunkte }: Omit<LoadedLesegang, 'id'>,
	scene: Scene,
	text: {
		readonly file: string
		readonly title: string
		readonly body: string
		readonly url: string
	},
): Lesegang {
	const cut = cutQuotes(
		text.file,
		text.body,
		blickpunkte.map(({ opening }) => opening),
		text.title,
	)
	if ('problem' in cut) {
		const { index, reason } = cut.problem
		throw new ContentValidationError(
			file,
			`blickpunkte.${index}.opening`,
			`${reason} (in ${text.file})`,
		)
	}

	const resolved = blickpunkte.map((blickpunkt, index): Blickpunkt => {
		for (const field of SELECTIONS) {
			blickpunkt[field]?.forEach((selector, position) => {
				const problem = selectorProblem(scene.nodes, selector)
				if (problem) {
					throw new ContentValidationError(
						file,
						`blickpunkte.${index}.${field}.${position}`,
						problem,
					)
				}
			})
		}
		const { title, lesehilfe, drawn, emphasised, framed, mark = framed } = blickpunkt
		function idsOf(selection: Selector[] | undefined) {
			return selection && selectNodes(scene.nodes, selection).map(({ id }) => id)
		}
		function boxOf(selection: Selector[] | undefined) {
			return selection && boxAround(nodesOnSheet(selectNodes(scene.nodes, selection)), scene)
		}
		const markBox = boxOf(mark)
		const { saetze, suchworte, ueberschrift } = cut.quotes[index]
		return {
			title,
			lesehilfe,
			saetze,
			suchworte,
			stelle: stelleOf(text.url, ueberschrift, suchworte),
			drawn: idsOf(drawn),
			emphasised: idsOf(emphasised),
			framed: boxOf(framed),
			mark: markBox && { x: markBox.x, y: markBox.y },
		}
	})
	return { introduction, blickpunkte: resolved }
}
