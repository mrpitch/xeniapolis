import { createRequire } from 'node:module'

import { BODY_FIELD, ContentValidationError } from './errors'

// The JavaScript of an `{expression}`, parsed.
interface Expression {
	readonly data?: { readonly estree?: unknown }
}

// One node of a body's syntax tree (mdast), reduced to what the content layer
// reads. `name` and `attributes` are a component's or a literal tag's.
export interface BodyNode {
	readonly type: string
	readonly children?: readonly BodyNode[]
	readonly value?: string
	readonly depth?: number
	readonly url?: string
	// The description of an image.
	readonly alt?: string | null
	readonly name?: string | null
	readonly attributes?: readonly {
		readonly name?: string
		readonly value?: string | ({ readonly value: string } & Expression) | null
	}[]
	readonly data?: Expression['data']
}

const require = createRequire(import.meta.url)

let processor: ReturnType<typeof import('@mdx-js/mdx').createProcessor> | undefined

// The MDX compiler takes longer to load than the rest of the content layer, and
// most tests and scripts that import the layer never parse a body (issue #383).
// So the first parse loads it, with `require` because parsing is synchronous.
function mdxProcessor() {
	if (!processor) {
		const mdx = require('@mdx-js/mdx') as typeof import('@mdx-js/mdx')
		processor = mdx.createProcessor()
	}
	return processor
}

// `next dev` builds the graph on every request, and a Teil can have 18,000 words.
const parsed = new Map<string, BodyNode>()

// A body as the MDX compiler reads it, so what looks like a heading, a link or
// a component in a code block or a comment is none here either. `file` holds the
// body, for the error a syntax problem in it throws.
export function parseBody(file: string, body: string): BodyNode {
	const known = parsed.get(body)
	if (known) return known
	const mdx = mdxProcessor()
	try {
		const tree = mdx.parse(body) as BodyNode
		parsed.set(body, tree)
		return tree
	} catch (error) {
		const reason = error instanceof Error ? error.message : String(error)
		throw new ContentValidationError(file, BODY_FIELD, `invalid MDX: ${reason}`)
	}
}

// Every node of a tree in document order, the order a page renders them in.
export function listNodes(node: BodyNode): BodyNode[] {
	return [node, ...(node.children ?? []).flatMap(listNodes)]
}

// A place where the manuscript has nothing: the mark `<Luecke />` (ADR-0008), or
// a picture that is missing.
export function isGap(node: BodyNode): boolean {
	if (node.name === 'Abbildung') return !listNodes(node).some(({ type }) => type === 'image')
	return node.name === 'Luecke'
}

const BLOCK_CONTAINERS = new Set(['root', 'blockquote', 'list', 'listItem', 'mdxJsxFlowElement'])

export function isFussnote(node: BodyNode): boolean {
	return node.name === 'Fussnote'
}

// The words a reader sees in a node, without images and component tags. Those of a
// footnote stand at the end of the page, so they aren't part of the text around it.
export function textOf(node: BodyNode): string {
	if (isFussnote(node)) return ''
	if (node.type === 'text' || node.type === 'inlineCode' || node.type === 'code') {
		return node.value ?? ''
	}
	if (node.type === 'break' || node.name === 'br') return ' '
	const text = (node.children ?? []).map(textOf).join(BLOCK_CONTAINERS.has(node.type) ? '\n' : '')
	return node.name === 'td' || node.name === 'th' ? `${text}\n` : text
}

// A line break in the source is a space on the page. A no-break space stays what it is.
export function toLine(text: string): string {
	return text.replace(/[ \t\r\n]+/g, ' ').trim()
}

// Whether an `{expression}`, in the text or in a prop, writes a tag. The tree doesn't list such a tag, so
// nothing that walks it can see one.
export function hidesMarkup(node: BodyNode): boolean {
	const props = (node.attributes ?? []).map(({ value }) =>
		typeof value === 'object' ? value?.data?.estree : undefined,
	)
	return /"type":"JSX(Element|Fragment)"/.test(JSON.stringify([node.data?.estree, ...props]))
}

// A component's prop when it is a plain string, in quotes or in braces.
export function stringProp(node: BodyNode, name: string): string | undefined {
	const value = node.attributes?.find((attribute) => attribute.name === name)?.value
	if (typeof value === 'string') return value
	return /^\s*(["'`])(.*)\1\s*$/.exec(value?.value ?? '')?.[2]
}
