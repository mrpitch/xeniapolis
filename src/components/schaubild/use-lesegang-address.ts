import * as React from 'react'

// What the address says about a Lesegang.
interface LesegangPlace {
	// The Blickpunkt in view, from 1; undefined for the introduction.
	readonly nummer?: number
	// The key of the chosen label (issue #371).
	readonly key?: string
}

// `replaceState` tells nobody that the address has changed.
const CHANGE_EVENT = 'lesegangchange'

const EVENTS = [CHANGE_EVENT, 'hashchange', 'popstate']

function subscribe(onChange: () => void) {
	EVENTS.forEach((name) => window.addEventListener(name, onChange))
	return () => EVENTS.forEach((name) => window.removeEventListener(name, onChange))
}

// As `location.hash` has it: the browser escapes the same letters.
function keyPart(key: string): string {
	return encodeURIComponent(`beschriftung-${key}`)
}

function placeIn(hash: string, count: number, keys: readonly string[]): LesegangPlace {
	const parts = hash.slice(1).split('&')
	const digits = parts.map((part) => /^blickpunkt-(\d+)$/.exec(part)?.[1]).find(Boolean)
	const nummer = Number(digits)
	return {
		nummer: nummer >= 1 && nummer <= count ? nummer : undefined,
		key: keys.find((key) => parts.includes(keyPart(key))),
	}
}

function setPlace({ nummer, key }: LesegangPlace) {
	const { pathname, search } = window.location
	const parts = [
		...(nummer === undefined ? [] : [`blickpunkt-${nummer}`]),
		...(key === undefined ? [] : [keyPart(key)]),
	]
	// The same page stands in one entry of the history, so Back leaves it at once.
	window.history.replaceState(
		null,
		'',
		parts.length === 0 ? pathname + search : `#${parts.join('&')}`,
	)
	window.dispatchEvent(new Event(CHANGE_EVENT))
}

// The Blickpunkt in view and the chosen label, as the address has them (issues #368 and #371):
// `#blickpunkt-3&beschriftung-agora`, or one of the two. Neither for a number or a key the
// Lesegang doesn't have, and in the exported page until it has hydrated.
function useLesegangAddress(count: number, keys: readonly string[]) {
	const hash = React.useSyncExternalStore(
		subscribe,
		() => window.location.hash,
		() => '',
	)
	return [placeIn(hash, count, keys), setPlace] as const
}

export { useLesegangAddress }
