import { replaceFragment, useAddress } from '@/lib/hooks/use-address'

import { blickpunktAnchor, blickpunktOfHash } from './blickpunkt-anchor'

function numberInAddress({ hash }: Location): number | undefined {
	return blickpunktOfHash(hash)
}

function setNumberInAddress(nummer: number | undefined) {
	replaceFragment(nummer === undefined ? undefined : blickpunktAnchor(nummer))
}

// The Blickpunkt in view, from 1, as the address has it (issue #368): `#blickpunkt-3`.
// Undefined for the introduction, for a number the Lesegang doesn't have, and in the exported
// page until it has hydrated.
function useBlickpunkt(count: number) {
	const nummer = useAddress(numberInAddress, undefined)
	const isInLesegang = nummer !== undefined && nummer >= 1 && nummer <= count
	return [isInLesegang ? nummer : undefined, setNumberInAddress] as const
}

export { useBlickpunkt }
