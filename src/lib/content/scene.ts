import { z } from 'zod'

// The contract of a scene (issue #359, content-layer.md, "Schaubilder"): the drawing of
// a Schaubild as data, one flat list of nodes in the order they are painted. Lengths
// are in pixels of the slide, type sizes in points. Every object is strict, so a
// field that nothing draws fails instead of getting lost.

const colorSchema = z.string().regex(/^#[0-9a-f]{6}$/i, 'expected a colour as #rrggbb')
const lengthSchema = z.number().nonnegative()
// The mark of a slide's content: the same slide embedded in several decks has the same one.
const hashSchema = z.string().regex(/^[0-9a-f]{10,}$/, 'expected a hash of at least 10 hex digits')

const runSchema = z.strictObject({
	text: z.string(),
	size: z.number().positive().default(18),
	bold: z.boolean().default(false),
	italic: z.boolean().default(false),
	color: colorSchema.default('#000000'),
	// The author's typeface, where the text sets one of its own.
	font: z.string().min(1).optional(),
	href: z.string().min(1).optional(),
})

const textSchema = z.strictObject({
	anchor: z.enum(['top', 'middle', 'bottom']),
	// Lines break only where the author broke them.
	nowrap: z.boolean().default(false),
	// Left, top, right, bottom.
	insets: z
		.tuple([lengthSchema, lengthSchema, lengthSchema, lengthSchema])
		.default([9.6, 4.8, 9.6, 4.8]),
	paragraphs: z
		.array(
			z.strictObject({
				align: z.enum(['left', 'center', 'right', 'justify']),
				runs: z.array(runSchema).min(1),
			}),
		)
		.min(1),
})

export type SceneText = z.infer<typeof textSchema>

const nodeShape = {
	id: z.string().min(1),
	// The box before it is turned, on the sheet of the whole scene.
	x: z.number(),
	y: z.number(),
	width: lengthSchema,
	height: lengthSchema,
	// Clockwise, in degrees, around the middle of the box.
	rotation: z.number().default(0),
	flipH: z.boolean().default(false),
	flipV: z.boolean().default(false),
	// How much an embedded slide is made smaller: its texts and insets are given in the
	// size they have on their own slide.
	scale: z.number().positive().default(1),
	// The frame of the embedded slide the node lies on.
	parent: z.string().min(1).optional(),
}

const nodeSchema = z.discriminatedUnion('kind', [
	z.strictObject({
		...nodeShape,
		kind: z.literal('shape'),
		// The name of the form in PowerPoint ("rect", "roundRect", "bentArrow").
		shape: z.string().min(1),
		// The form's adjust values in their order, each PowerPoint's own divided by 100000: how
		// round a corner is, how thick a frame, where an arc starts.
		adjust: z.array(z.number()).min(1).optional(),
		// The outline of a "custom" form, as the `d` of an SVG path with absolute commands. It is
		// drawn in the node's box in the size of its own slide (`width / scale`), before a flip.
		path: z
			.string()
			.regex(/^M[\d\s.,MLHVCSQTAZe-]+$/, 'expected an SVG path with absolute commands')
			.optional(),
		fill: colorSchema.optional(),
		fillOpacity: z.number().min(0).max(1).default(1),
		line: colorSchema.optional(),
		lineWidth: lengthSchema.default(1),
		href: z.string().min(1).optional(),
		text: textSchema.optional(),
	}),
	z.strictObject({
		...nodeShape,
		kind: z.literal('connector'),
		line: colorSchema,
		lineWidth: lengthSchema.default(1),
		arrowStart: z.boolean().default(false),
		arrowEnd: z.boolean().default(false),
	}),
	z.strictObject({
		...nodeShape,
		kind: z.literal('image'),
		src: z.string().regex(/^[^/\\]+$/, 'expected the name of a file next to the scene'),
	}),
	// An embedded slide. Without a background, what lies under it shows through.
	z.strictObject({
		...nodeShape,
		kind: z.literal('frame'),
		background: colorSchema.optional(),
		slideWidth: z.number().positive(),
		slideHeight: z.number().positive(),
		hash: hashSchema.optional(),
	}),
])

export type SceneNode = z.infer<typeof nodeSchema>

export const sceneSchema = z
	.strictObject({
		// The state of the Schaubild: a Draft until its owner released it (ADR-0009).
		draft: z.boolean().default(false),
		// The mark of the slide it was drawn from, which a frame that holds the same slide carries too.
		hash: hashSchema.optional(),
		width: z.number().positive(),
		height: z.number().positive(),
		background: colorSchema,
		nodes: z.array(nodeSchema),
	})
	.superRefine(({ nodes }, ctx) => {
		const ids = new Set<string>()
		const frames = new Set<string>()
		nodes.forEach((node, index) => {
			const { id, kind, parent } = node
			if (node.kind === 'shape' && (node.shape === 'custom') !== (node.path !== undefined)) {
				ctx.addIssue({
					code: 'custom',
					path: ['nodes', index, 'path'],
					message: 'a "custom" shape needs a path, and no other shape has one',
				})
			}
			if (ids.has(id)) {
				ctx.addIssue({
					code: 'custom',
					path: ['nodes', index, 'id'],
					message: `the ID "${id}" is used twice`,
				})
			}
			if (parent !== undefined && !frames.has(parent)) {
				ctx.addIssue({
					code: 'custom',
					path: ['nodes', index, 'parent'],
					message: `"${parent}" is not a frame listed before this node`,
				})
			}
			ids.add(id)
			if (kind === 'frame') frames.add(id)
		})
	})

export type Scene = Omit<z.infer<typeof sceneSchema>, 'draft'>

// The group of a Schaubild: the ones that lie in it, in their order (issue #366). One without an
// Abbildung has the texts here that an Abbildung would give it; one with its own is only named.
export const groupSchema = z.array(
	z
		.strictObject({
			slug: z.string().min(1),
			title: z.string().min(1).optional(),
			description: z.string().min(1).optional(),
		})
		.refine(({ title, description }) => (title === undefined) === (description === undefined), {
			message: 'has a title and a description, or neither',
		}),
)

export type Group = z.infer<typeof groupSchema>
