import { useSyncExternalStore } from 'react'

// Tailwind's `lg`.
export const WIDE_SCREEN = '(width >= 64rem)'

function subscribe(onChange: () => void) {
	const query = window.matchMedia(WIDE_SCREEN)
	query.addEventListener('change', onChange)
	return () => query.removeEventListener('change', onChange)
}

// Whether the window is at least `lg` wide. False in the exported page, so also
// without JavaScript, until the page has hydrated.
export function useIsWide(): boolean {
	return useSyncExternalStore(
		subscribe,
		() => window.matchMedia(WIDE_SCREEN).matches,
		() => false,
	)
}
