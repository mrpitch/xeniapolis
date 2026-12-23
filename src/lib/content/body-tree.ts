import { createProcessor } from '@mdx-js/mdx'

import { BODY_FIELD, ContentValidationError } from './errors'

// One node of a body's syntax tree (mdast), reduced to what the content layer
// reads. `name` and `attributes` are a component's or a literal tag's.
export interface BodyNode {
	readonly type: string
	readonly children?: readonly BodyNode[]
	readonly value?: string
	readonly depth?: number
	readonly url?: string
	readonly name?: string | null
	readonly attributes?: readonly {
		readonly name?: string
		readonly value?: string | { readonly value: string } | null
	}[]
}

const processor = createProcessor()

// `next dev` builds the graph on every request, and a Teil can have 18,000 words.
const parsed = new Map<string, BodyNode>()

// A body as the MDX compiler reads it, so what looks like a heading, a link or
// a component in a code block or a comment is none here either. `file` holds the
// body, for the error a syntax problem in it throws.
export function parseBody(file: string, body: string): BodyNode {
	const known = parsed.get(body)
	if (known) return known
	try {
		const tree = processor.parse(body) as BodyNode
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

// A gap in the manuscript, marked with `<Luecke />` (ADR-0008).
export function isGap(node: BodyNode): boolean {
	return node.name === 'Luecke'
}

const BLOCK_CONTAINERS = new Set(['root', 'blockquote', 'list', 'listItem', 'mdxJsxFlowElement'])

// The words a reader sees in a node, without images and component tags.
export function textOf(node: BodyNode): string {
	if (node.type === 'text' || node.type === 'inlineCode' || node.type === 'code') {
		return node.value ?? ''
	}
	if (node.type === 'break') return ' '
	return (node.children ?? []).map(textOf).join(BLOCK_CONTAINERS.has(node.type) ? '\n' : '')
}

// A component's prop when it is a plain string, in quotes or in braces.
export function stringProp(node: BodyNode, name: string): string | undefined {
	const value = node.attributes?.find((attribute) => attribute.name === name)?.value
	if (typeof value === 'string') return value
	return /^\s*(["'`])(.*)\1\s*$/.exec(value?.value ?? '')?.[2]
}
