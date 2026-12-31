import { useSyncExternalStore } from 'react'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function subscribe(onChange: () => void) {
	const query = window.matchMedia(REDUCED_MOTION)
	query.addEventListener('change', onChange)
	return () => query.removeEventListener('change', onChange)
}

// Whether the reader has asked the system for less motion, for what moves by script. CSS has
// `motion-safe:`. True in the exported page until it has hydrated.
export function usePrefersReducedMotion(): boolean {
	return useSyncExternalStore(
		subscribe,
		() => window.matchMedia(REDUCED_MOTION).matches,
		() => true,
	)
}
