import { usePathname } from 'next/navigation'
import * as React from 'react'

// `replaceState` tells nobody that the address has changed.
const CHANGE_EVENT = 'addresschange'

const EVENTS = [CHANGE_EVENT, 'hashchange', 'popstate']

function subscribe(onChange: () => void) {
	EVENTS.forEach((name) => window.addEventListener(name, onChange))
	return () => EVENTS.forEach((name) => window.removeEventListener(name, onChange))
}

// What `read` finds in the address of the page, and `initial` in the exported page until it has
// hydrated. On a step to another page the router renders that one while the address is still the old
// one; `initial` stands in until it has changed.
function useAddress<Value extends string | number | undefined>(
	read: (location: Location) => Value,
	initial: Value,
): Value {
	const pathname = usePathname()
	return React.useSyncExternalStore(
		subscribe,
		() => (window.location.pathname === pathname ? read(window.location) : initial),
		() => initial,
	)
}

// Puts another fragment, without the "#", in the address, or none. The same page stands in one
// entry of the history, so Back leaves it at once.
function replaceFragment(fragment: string | undefined) {
	const { pathname, search } = window.location
	window.history.replaceState(null, '', fragment === undefined ? pathname + search : `#${fragment}`)
	window.dispatchEvent(new Event(CHANGE_EVENT))
}

export { replaceFragment, useAddress }
