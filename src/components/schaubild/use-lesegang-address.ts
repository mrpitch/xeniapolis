import { replaceFragment, useAddress } from '@/lib/hooks/use-address'

import { blickpunktAnchor, blickpunktOfHash } from './blickpunkt-anchor'

// What the address says about a Lesegang.
interface LesegangPlace {
	// The Blickpunkt in view, from 1; undefined for the introduction.
	readonly nummer?: number
	// The key of the chosen label (issue #371).
	readonly key?: string
}

function readHash({ hash }: Location): string {
	return hash
}

// As `location.hash` has it: the browser escapes the same letters.
function keyPart(key: string): string {
	return encodeURIComponent(`beschriftung-${key}`)
}

function placeIn(hash: string, count: number, keys: readonly string[]): LesegangPlace {
	const parts = hash.slice(1).split('&')
	const nummer = blickpunktOfHash(hash)
	const isInLesegang = nummer !== undefined && nummer >= 1 && nummer <= count
	return {
		nummer: isInLesegang ? nummer : undefined,
		key: keys.find((key) => parts.includes(keyPart(key))),
	}
}

function setPlace({ nummer, key }: LesegangPlace) {
	const parts = [
		...(nummer === undefined ? [] : [blickpunktAnchor(nummer)]),
		...(key === undefined ? [] : [keyPart(key)]),
	]
	replaceFragment(parts.length === 0 ? undefined : parts.join('&'))
}

// The Blickpunkt in view and the chosen label, as the address has them (issues #368 and #371):
// `#blickpunkt-3&beschriftung-agora`, or one of the two. Neither for a number or a key the
// Lesegang doesn't have, and in the exported page until it has hydrated.
function useLesegangAddress(count: number, keys: readonly string[]) {
	const hash = useAddress(readHash, '')
	return [placeIn(hash, count, keys), setPlace] as const
}

export { useLesegangAddress }
