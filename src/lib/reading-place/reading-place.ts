// Where the reader was on a page when they jumped away from it, kept in the history
// entry they left. The browser keeps that too, but for an address with a hash Chromium
// goes back to the heading of the hash, however far the reader had read on from there.
const PLACE = 'readingPlace'

interface NavigateEvent {
	readonly preventDefault: () => void
}

function placeIn(state: unknown): number | undefined {
	if (typeof state !== 'object' || state === null || !(PLACE in state)) return undefined
	return typeof state[PLACE] === 'number' ? state[PLACE] : undefined
}

// Call this before the page navigates.
export function rememberPlace() {
	const { history, scrollY } = window
	// The rest is the state of the router, which it needs to restore the page.
	history.replaceState({ ...history.state, [PLACE]: scrollY }, '')
}

// For `onNavigate` of a link to a chapter or a Teil. The router does nothing for a link
// to the address the page already has, such as the last chapter jumped to: scrolling
// away from it doesn't change the address. This makes that jump itself, with a history
// entry of its own.
export function jumpFromPlace(url: string, event: NavigateEvent) {
	const { history, location } = window
	const { state } = history
	rememberPlace()
	const target = new URL(url, location.href)
	if (target.href !== location.href) return
	event.preventDefault()
	history.pushState(state, '')
	const heading = document.getElementById(decodeURIComponent(target.hash.slice(1)))
	if (heading) heading.scrollIntoView()
	else window.scrollTo(0, 0)
}

// Scrolls to the place kept in the current history entry, once: a later reload shall
// not go back there.
export function returnToPlace() {
	const { history } = window
	const place = placeIn(history.state)
	if (place === undefined) return
	history.replaceState({ ...history.state, [PLACE]: undefined }, '')
	window.scrollTo(0, place)
}
