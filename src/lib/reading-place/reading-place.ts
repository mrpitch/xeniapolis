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

// The browser does nothing for the address it is already at, so this adds the history
// entry and scrolls. A closed <details> hides the place; the browser opens it for a new
// address, so this does the same.
function jumpToSameAddress(hash: string, state: unknown) {
	window.history.pushState(state, '')
	const target = document.getElementById(decodeURIComponent(hash.slice(1)))
	const details = target?.closest('details')
	if (details) details.open = true
	if (target) target.scrollIntoView()
	else window.scrollTo(0, 0)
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
	jumpToSameAddress(target.hash, state)
}

// For `onNavigate` of a link to a place on the same page that shall look jumped to
// (`:target`), such as a footnote. The router changes the address without the browser
// noticing, so this lets the browser jump. Its new history entry gets the state of the
// router, without which Back from another page would stay there.
export function jumpWithinPage(hash: string, event: NavigateEvent) {
	const { history, location } = window
	const { state } = history
	event.preventDefault()
	rememberPlace()
	if (location.hash === hash) {
		jumpToSameAddress(hash, state)
		return
	}
	location.hash = hash
	history.replaceState(state, '')
	// Given an address, the router takes it over. Otherwise it would think that the page
	// is still at the last chapter it led to, and not lead there again.
	history.replaceState(null, '', location.href)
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
