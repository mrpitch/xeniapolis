import { wordsOf } from '@/lib/utils/words-of'

import type { SceneNode } from './scene'
import type { Schaubild, SchaubildVerweis, VerwandtesSchaubild } from './types'

const MIN_KEY_LENGTH = 5

// The author signs slides with this name, so it connects nothing.
const SIGNATURE = 'helmvolk'

const DATE_WORD =
	/^(?:jan(?:uar)?|feb(?:ruar)?|märz?|mrz|apr(?:il)?|mai|juni?|juli?|aug(?:ust)?|sept?(?:ember)?|okt(?:ober)?|nov(?:ember)?|dez(?:ember)?|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonnabend|sonntag)$/

const ADDRESSES = [
	// On the web, and for mail.
	/@|https?:|www\.|\p{L}\.(?:de|at|ch|eu|net|com|org|info)(?!\p{L})/iu,
	// A street with a number: "Hauptstr. 12", "Marktplatz 5", but not "Weg 3" or "Arbeitsplatz 4.0".
	/(?:str\.|straße|strasse|\p{L}(?:weg|platz|allee|gasse))\s*\d+(?![\d.,]*\d)/iu,
	// A postcode with its town.
	/(?<!\d)\d{5}\s+\p{L}/u,
]

// What is left of a label when case, blanks, hyphens and punctuation don't count. A slide breaks
// "Welt-Sichten" where another one has room for "Weltsichten".
function verweisKey(words: string): string {
	return words.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
}

// "20200809 1444", "28v47" and "2050: CO2 = 0": digits and not one word of three letters.
function isNumber(words: string): boolean {
	return /\d/.test(words) && !/\p{L}{3}/u.test(words)
}

// "12. September 2020": numbers and the names of months and days, nothing else.
function isDate(words: string): boolean {
	const parts = words.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
	return /\d/.test(words) && parts.every((part) => /^\d+$/.test(part) || DATE_WORD.test(part))
}

function isTerm(words: string, key: string): boolean {
	return (
		key.length >= MIN_KEY_LENGTH &&
		key !== SIGNATURE &&
		!isNumber(words) &&
		!isDate(words) &&
		!ADDRESSES.some((address) => address.test(words))
	)
}

// The labels of a sheet that can connect it to another one, by their key. Those of an embedded
// slide belong to that slide.
function labelsOf(nodes: readonly SceneNode[]): Map<string, SchaubildVerweis> {
	const labels = new Map<string, SchaubildVerweis>()
	for (const node of nodes) {
		if (node.kind !== 'shape' || node.parent !== undefined) continue
		const text = wordsOf(node.text)
		const key = verweisKey(text)
		if (!isTerm(text, key)) continue
		const known = labels.get(key)
		labels.set(key, {
			key,
			text: known?.text ?? text,
			nodeIds: [...(known?.nodeIds ?? []), node.id],
		})
	}
	return labels
}

// The Schaubilder that share a label with this one (issue #367), in the order of `schaubilder`, which
// are the ones a graph shows. Each has the shared labels as they stand on this one, by alphabet.
export function verwandteOf(id: string, schaubilder: readonly Schaubild[]): VerwandtesSchaubild[] {
	const current = schaubilder.find((schaubild) => schaubild.id === id)
	if (!current) return []

	const own = [...labelsOf(current.scene.nodes).values()].sort((a, b) =>
		a.text.localeCompare(b.text, 'de'),
	)
	return schaubilder.flatMap((schaubild) => {
		if (schaubild.id === id) return []
		const others = labelsOf(schaubild.scene.nodes)
		const verweise = own.filter(({ key }) => others.has(key))
		return verweise.length > 0 ? [{ schaubild, verweise }] : []
	})
}
