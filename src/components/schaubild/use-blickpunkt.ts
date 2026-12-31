import * as React from 'react'

// `replaceState` tells nobody that the address has changed.
const CHANGE_EVENT = 'blickpunktchange'

const EVENTS = [CHANGE_EVENT, 'hashchange', 'popstate']

function subscribe(onChange: () => void) {
	EVENTS.forEach((name) => window.addEventListener(name, onChange))
	return () => EVENTS.forEach((name) => window.removeEventListener(name, onChange))
}

function numberInAddress(): number | undefined {
	const digits = /^#blickpunkt-(\d+)$/.exec(window.location.hash)?.[1]
	return digits === undefined ? undefined : Number(digits)
}

function setNumberInAddress(nummer: number | undefined) {
	const { pathname, search } = window.location
	// The same page stands in one entry of the history, so Back leaves it at once.
	window.history.replaceState(
		null,
		'',
		nummer === undefined ? pathname + search : `#blickpunkt-${nummer}`,
	)
	window.dispatchEvent(new Event(CHANGE_EVENT))
}

// The Blickpunkt in view, from 1, as the address has it (issue #368): `#blickpunkt-3`.
// Undefined for the introduction, for a number the Lesegang doesn't have, and in the exported
// page until it has hydrated.
function useBlickpunkt(count: number) {
	const nummer = React.useSyncExternalStore(subscribe, numberInAddress, () => undefined)
	const isInLesegang = nummer !== undefined && nummer >= 1 && nummer <= count
	return [isInLesegang ? nummer : undefined, setNumberInAddress] as const
}

export { useBlickpunkt }
