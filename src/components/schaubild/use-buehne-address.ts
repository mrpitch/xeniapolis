import * as React from 'react'

import { replaceFragment, useAddress } from '@/lib/hooks/use-address'
import { verweisAnchor } from '@/lib/utils/verweis-anchor'

import { blickpunktAnchor, blickpunktOfHash } from './blickpunkt-anchor'

// What the address says about the stage of a Schaubild.
interface BuehnePlace {
	// The Blickpunkt in view, from 1; undefined for the introduction.
	readonly nummer?: number
	// The key of the chosen label (issue #371).
	readonly key?: string
	// The key of the picked Verweis (issue #367). Never beside a chosen label.
	readonly verweis?: string
}

function readHash({ hash }: Location): string {
	return hash
}

// As `location.hash` has it: the browser escapes the same letters.
function keyPart(key: string): string {
	return encodeURIComponent(`beschriftung-${key}`)
}

// What a stage has that an address can name.
interface BuehneInhalt {
	// How many Blickpunkte.
	readonly count: number
	// The labels its Lesegang names, and its Verweise.
	readonly keys: readonly string[]
	readonly verweise: readonly string[]
}

function placeIn(hash: string, { count, keys, verweise }: BuehneInhalt): BuehnePlace {
	const parts = hash.slice(1).split('&')
	const nummer = blickpunktOfHash(hash)
	const isInLesegang = nummer !== undefined && nummer >= 1 && nummer <= count
	const key = keys.find((item) => parts.includes(keyPart(item)))
	return {
		nummer: isInLesegang ? nummer : undefined,
		key,
		verweis:
			key === undefined ? verweise.find((item) => parts.includes(verweisAnchor(item))) : undefined,
	}
}

function setPlace({ nummer, key, verweis }: BuehnePlace) {
	const parts = [
		...(nummer === undefined ? [] : [blickpunktAnchor(nummer)]),
		...(key === undefined ? [] : [keyPart(key)]),
		...(verweis === undefined ? [] : [verweisAnchor(verweis)]),
	]
	replaceFragment(parts.length === 0 ? undefined : parts.join('&'))
}

// The Blickpunkt in view and the chosen label or the picked Verweis, as the address has them (issues
// #368, #371 and #367): `#blickpunkt-3&beschriftung-agora`, `#blickpunkt-3&verweis-agora`, or one
// alone. So the address can be shared, and Back restores them. None for a number or a key the stage
// doesn't have, and in the exported page until it has hydrated. Such a number leaves the address: the
// links to other Schaubilder would hand it on as the place the reader left (herkunft.ts).
function useBuehneAddress(inhalt: BuehneInhalt) {
	const hash = useAddress(readHash, '')
	const place = placeIn(hash, inhalt)
	const isNummerUnknown = blickpunktOfHash(hash) !== undefined && place.nummer === undefined

	const dropNummer = React.useEffectEvent(() => setPlace(place))

	React.useEffect(() => {
		if (isNummerUnknown) dropNummer()
	}, [isNummerUnknown])

	return [place, setPlace] as const
}

export { placeIn, useBuehneAddress }
