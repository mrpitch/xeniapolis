import type { SceneNode } from '@/lib/content'

import { karteiKind, linesOf } from './kartei-kind'
import { labelKey } from './label-key'
import { STOP_WORDS } from './stop-words'

// The words of a Lesegang that stand as labels in the picture (issue #371,
// content-layer.md, "The Lesegang").

// One label of a sheet with every node that carries it.
interface Beschriftung {
	// From its whole text.
	readonly key: string
	// Its first line if that is a name, or its whole text.
	readonly text: string
	readonly nodeIds: readonly string[]
}

// A label the Lesegang names, with the Blickpunkte whose text does, from 1.
interface GenannteBeschriftung extends Beschriftung {
	readonly blickpunkte: readonly number[]
}

// A piece of a text. With keys, it is the name of these labels.
interface TextStueck {
	readonly text: string
	readonly keys?: readonly string[]
}

interface Texte {
	readonly lesehilfe: string
	readonly saetze: readonly string[]
}

type Tied<Blickpunkt extends Texte> = Omit<Blickpunkt, keyof Texte> & {
	readonly lesehilfe: readonly TextStueck[]
	readonly saetze: readonly (readonly TextStueck[])[]
}

interface Match {
	readonly start: number
	readonly end: number
	readonly keys: readonly string[]
}

// The endings of a German word that don't make it another one.
const ENDINGS = 'ens|ern|en|er|es|em|e|n|s'
const ENDING = new RegExp(`(?:${ENDINGS})$`)

// A shorter word would lose a part of itself: "Regen".
const MIN_INFLECTED_LENGTH = 6

// Shorter names are codes and rests of a word.
const MIN_NAME_LENGTH = 4

// The author names the numbered circles in brackets, also after a word: "(horizontal; 3-4, 7)",
// "(13; 15)", "(13, 15 und 17)".
const NUMBER_LIST =
	/\((?:[^()\d;]*;\s*)?\d{1,2}(?:(?:\s*[,;–-]\s*|\s+(?:(?:und|bis)\s+)?)\d{1,2})*\)/g

// A range in such a list, or one number.
const NUMBER_RANGE = /(\d{1,2})(?:\s*[–-]\s*|\s+bis\s+)(\d{1,2})|\d{1,2}/g

function escapeRegExp(text: string): string {
	return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// A name with any ending or none on each of its words. What looks like an ending can belong to the
// word, as in "Vision" and "Wasser", so a word answers with and without it.
function namePattern(name: string): string {
	return name
		.split(' ')
		.map((word) => {
			const stem = word.length < MIN_INFLECTED_LENGTH ? word : word.replace(ENDING, '')
			return `(?:${escapeRegExp(word)}|${escapeRegExp(stem)})(?:${ENDINGS})?`
		})
		.join('\\s+')
}

function isFormOf(name: string, other: string): boolean {
	return new RegExp(`^${namePattern(other)}$`, 'u').test(name)
}

function isStopWord(name: string): boolean {
	return STOP_WORDS.some((word) => isFormOf(name, word) || isFormOf(word, name))
}

// A hyphen before a line break: gone inside a word, kept between two.
function closeHyphens(words: string): string {
	return words.replace(/(?<=\p{L})- (?=\p{Ll})/gu, '').replace(/(?<=\p{L})- /gu, '-')
}

// The names some words of a label answer to.
function namesOf(words: string): string[] {
	const closed = [words, closeHyphens(words)]
	const withoutLetter = closed.map((name) => name.replace(/^\p{Lu} /u, ''))
	return [...closed, ...withoutLetter]
		.flatMap((name) => [name, name.replace(/[.,:;!?]+$/, '')])
		.filter(
			(name) =>
				labelKey(name).length >= MIN_NAME_LENGTH &&
				/\p{L}{3}/u.test(name) &&
				!name.endsWith('-') &&
				!isStopWord(name),
		)
}

// The name as whole words in a text.
function patternOf(name: string): RegExp {
	return new RegExp(`(?<![\\p{L}\\p{N}-])${namePattern(name)}(?![\\p{L}\\p{N}-])`, 'gu')
}

// The labels of a sheet, without those of an embedded slide, which belong to that slide. Of the
// numbers, only the circles count: the author points at those. This goes by the key, for the
// measurement "8‘‘" has the same one as the circle 8.
function beschriftungenOf(nodes: readonly SceneNode[]) {
	const byKey = new Map<string, Beschriftung & { readonly writings: readonly string[][] }>()
	for (const node of nodes) {
		if (node.kind !== 'shape' || node.parent !== undefined) continue
		const lines = linesOf(node)
		const text = lines.join(' ')
		const key = labelKey(text)
		if (key === '' || (/^\d+$/.test(key) && karteiKind(node) !== 'marke')) continue
		const known = byKey.get(key)
		byKey.set(key, {
			key,
			// The same label can be written in another way: "Welt-Sichten" and "Weltsichten".
			writings: [...(known?.writings ?? []), lines],
			text: known?.text ?? text,
			nodeIds: [...(known?.nodeIds ?? []), node.id],
		})
	}
	return [...byKey.values()]
}

// Finds the labels of a sheet in a text. A label answers to its whole text, its first line, both
// without a leading single letter and with a hyphen at a line break closed, in any German ending; a
// numbered circle only in a list of numbers in brackets.
function beschriftungsFinder(nodes: readonly SceneNode[]) {
	const labels = beschriftungenOf(nodes)
	const keysByName = new Map<string, Set<string>>()
	function add(words: string, key: string) {
		for (const name of namesOf(words)) {
			keysByName.set(name, (keysByName.get(name) ?? new Set()).add(key))
		}
	}
	// The whole texts first, so that a word leads to the label that says just this.
	labels.forEach(({ key, writings }) => writings.forEach((lines) => add(lines.join(' '), key)))
	labels.forEach(({ key, writings }) => writings.forEach(([first]) => add(first, key)))
	// The longest first: "Neue Arena" goes before "Arena".
	const names = [...keysByName]
		.toSorted(([a], [b]) => b.length - a.length)
		.map(([name, keys]) => ({ pattern: patternOf(name), keys: [...keys] }))
	const numbers = new Set(labels.map(({ key }) => key).filter((key) => /^\d+$/.test(key)))

	// The numbers of the circles between two others, in their order.
	function numbersBetween(from: number, to: number): string[] {
		return [...numbers]
			.filter((number) => Number(number) > from && Number(number) < to)
			.toSorted((a, b) => Number(a) - Number(b))
	}

	function matchesIn(text: string): Match[] {
		const matches: Match[] = []
		function takenAt(start: number, end: number) {
			return matches.findIndex((other) => start < other.end && end > other.start)
		}
		function addNumber(number: string, start: number) {
			const end = start + number.length
			// The label "Weg (3)" is one word, with its number.
			if (numbers.has(number) && takenAt(start, end) === -1) {
				matches.push({ start, end, keys: [number] })
			}
		}
		for (const { pattern, keys } of names) {
			for (const { 0: found, index: start } of text.matchAll(pattern)) {
				const end = start + found.length
				const taken = takenAt(start, end)
				if (taken === -1) {
					matches.push({ start, end, keys })
					continue
				}
				// The same words, for a label with another ending: "Vision" and "Visionen".
				const other = matches[taken]
				if (other.start === start && other.end === end) {
					matches[taken] = { start, end, keys: [...new Set([...other.keys, ...keys])] }
				}
			}
		}
		for (const list of text.matchAll(NUMBER_LIST)) {
			for (const { 0: words, 1: from, 2: to, index } of list[0].matchAll(NUMBER_RANGE)) {
				const start = list.index + index
				const between = numbersBetween(Number(from), Number(to))
				// A range is one word for all its circles, unless its two ends are all it has.
				if (between.length > 0) {
					const keys = [from, ...between, to].filter((number) => numbers.has(number))
					matches.push({ start, end: start + words.length, keys })
					continue
				}
				for (const { 0: number, index: offset } of words.matchAll(/\d+/g)) {
					addNumber(number, start + offset)
				}
			}
		}
		return matches.toSorted((a, b) => a.start - b.start)
	}

	// The whole text in pieces, in its order.
	function find(text: string): TextStueck[] {
		const pieces: TextStueck[] = []
		let position = 0
		for (const { start, end, keys } of matchesIn(text)) {
			if (start > position) pieces.push({ text: text.slice(position, start) })
			pieces.push({ text: text.slice(start, end), keys })
			position = end
		}
		if (position < text.length) pieces.push({ text: text.slice(position) })
		return pieces
	}

	return {
		beschriftungen: labels.map(({ key, text, writings: [[first]], nodeIds }): Beschriftung => ({
			key,
			text: namesOf(first).length > 0 ? first : text,
			nodeIds,
		})),
		find,
	}
}

// Ties the texts of a Lesegang to the labels of its picture: each text in pieces, and the labels
// they name with the Blickpunkte that do.
function tieLesegang<Blickpunkt extends Texte>(
	lesegang: readonly Blickpunkt[],
	nodes: readonly SceneNode[],
): { lesegang: Tied<Blickpunkt>[]; beschriftungen: GenannteBeschriftung[] } {
	const { beschriftungen, find } = beschriftungsFinder(nodes)
	const tied = lesegang.map((blickpunkt) => ({
		...blickpunkt,
		lesehilfe: find(blickpunkt.lesehilfe),
		saetze: blickpunkt.saetze.map(find),
	}))
	const keysByBlickpunkt = tied.map(
		({ lesehilfe, saetze }) =>
			new Set([lesehilfe, ...saetze].flat().flatMap(({ keys = [] }) => keys)),
	)
	return {
		lesegang: tied,
		beschriftungen: beschriftungen.flatMap((beschriftung) => {
			const blickpunkte = keysByBlickpunkt.flatMap((keys, index) =>
				keys.has(beschriftung.key) ? [index + 1] : [],
			)
			return blickpunkte.length > 0 ? [{ ...beschriftung, blickpunkte }] : []
		}),
	}
}

export { beschriftungsFinder, type GenannteBeschriftung, type TextStueck, type Tied, tieLesegang }
