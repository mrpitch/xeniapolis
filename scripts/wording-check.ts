// The wording check of the import (issue #334): the words a reader sees in a
// prepared text against the words of the document written from it. Every
// difference is listed; nothing is normalised away but white space.
import type { BodyNode } from '../src/lib/content/index'
import { isFussnote, listNodes, parseBody, stringProp } from '../src/lib/content/index'

// Stands where a footnote is marked, so a mark that moved shows, and before each
// footnote, so words that moved from one to the next show.
export const MARK = '[Fn]'

export interface Words {
	readonly text: string[]
	// Read apart from the text: the source lists them at its end, the result has
	// each at its mark.
	readonly footnotes: string[]
}

export interface Deviation {
	readonly kind: 'changed' | 'missing' | 'added'
	readonly source: string
	readonly result: string
	// The words of the source right before the difference.
	readonly after: string
}

// In the order a reader meets them in the props of one component.
const TEXT_PROPS = ['titel', 'zaehler', 'nenner']

const BLOCKS = new Set(['root', 'blockquote', 'list', 'listItem', 'table', 'mdxJsxFlowElement'])

function numberOf(node: BodyNode): string | undefined {
	const value = node.attributes?.find(({ name }) => name === 'n')?.value
	return typeof value === 'object' ? value?.value.trim() : value
}

export function splitWords(text: string): string[] {
	return text.normalize('NFC').split(/\s+/).filter(Boolean)
}

export function wordsOf(body: string, file = 'wording check'): Words {
	const tree = parseBody(file, body)
	// The footnotes of a source, written once in a list and named by number.
	const listed = new Map(
		listNodes(tree)
			.filter((node) => isFussnote(node) && numberOf(node) !== undefined)
			.map((node) => [numberOf(node), node]),
	)
	const footnotes: string[] = []
	const marked = new Set<BodyNode>()

	const childText = (node: BodyNode): string =>
		(node.children ?? []).map(read).join(BLOCKS.has(node.type) ? '\n' : '')

	function read(node: BodyNode): string {
		const { name, type } = node
		if (name === 'Fussnoten') return ''
		if (name === 'Fn' || name === 'Fussnote') {
			const note = name === 'Fn' ? listed.get(numberOf(node)) : node
			if (!note) return ''
			marked.add(note)
			const words = splitWords(childText(note))
			if (words.length === 0) return ''
			footnotes.push(MARK, ...words)
			return ` ${MARK} `
		}
		if (type === 'text' || type === 'inlineCode' || type === 'code') return node.value ?? ''
		if (type === 'break' || name === 'br') return ' '
		if (type.startsWith('mdx') && type.endsWith('Expression')) return ''
		const props = TEXT_PROPS.map((prop) => stringProp(node, prop) ?? '').join(' ')
		const caption = stringProp(node, 'unterschrift') ?? ''
		const text = [props.trim(), childText(node), caption].filter(Boolean).join(' ')
		return BLOCKS.has(type) || name === 'td' || name === 'th' || name === 'tr'
			? `\n${text}\n`
			: text
	}

	const text = splitWords(read(tree))
	// A listed footnote that nothing marks is text of the source all the same.
	for (const note of listed.values()) {
		if (note && !marked.has(note)) footnotes.push(MARK, ...splitWords(childText(note)))
	}
	return { text, footnotes }
}

// The pairs of equal words in a shortest edit script (Myers).
function matches(source: readonly string[], result: readonly string[]): [number, number][] {
	const max = source.length + result.length
	const trace: Map<number, number>[] = []
	let ends = new Map<number, number>([[1, 0]])
	let distance = 0
	search: for (; distance <= max; distance++) {
		trace.push(ends)
		const next = new Map<number, number>()
		for (let k = -distance; k <= distance; k += 2) {
			const down = k === -distance || (k !== distance && ends.get(k - 1)! < ends.get(k + 1)!)
			let x = down ? ends.get(k + 1)! : ends.get(k - 1)! + 1
			let y = x - k
			while (x < source.length && y < result.length && source[x] === result[y]) {
				x++
				y++
			}
			next.set(k, x)
			if (x >= source.length && y >= result.length) break search
		}
		ends = next
	}

	const pairs: [number, number][] = []
	let x = source.length
	let y = result.length
	for (let d = distance; d > 0; d--) {
		const previous = trace[d]
		const k = x - y
		const down = k === -d || (k !== d && previous.get(k - 1)! < previous.get(k + 1)!)
		const fromK = down ? k + 1 : k - 1
		const fromX = previous.get(fromK)!
		const startX = down ? fromX : fromX + 1
		while (x > startX) pairs.push([--x, --y])
		x = fromX
		y = fromX - fromK
	}
	while (x > 0 && y > 0) pairs.push([--x, --y])
	return pairs.reverse()
}

export function compareWords(source: readonly string[], result: readonly string[]): Deviation[] {
	const deviations: Deviation[] = []
	let x = 0
	let y = 0
	for (const [matchX, matchY] of [...matches(source, result), [source.length, result.length]]) {
		const gone = source.slice(x, matchX)
		const come = result.slice(y, matchY)
		if (gone.length > 0 || come.length > 0) {
			deviations.push({
				kind: gone.length === 0 ? 'added' : come.length === 0 ? 'missing' : 'changed',
				source: gone.join(' '),
				result: come.join(' '),
				after: source.slice(Math.max(0, x - 5), x).join(' '),
			})
		}
		x = matchX + 1
		y = matchY + 1
	}
	return deviations
}
