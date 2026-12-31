import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
	window.addEventListener('hashchange', onChange)
	return () => window.removeEventListener('hashchange', onChange)
}

// The fragment of the address with its "#", '' without one. Empty in the exported page until it
// has hydrated. A step to another page of the site fires no event, but whatever mounts there
// reads the new fragment.
export function useLocationHash(): string {
	return useSyncExternalStore(
		subscribe,
		() => window.location.hash,
		() => '',
	)
}
