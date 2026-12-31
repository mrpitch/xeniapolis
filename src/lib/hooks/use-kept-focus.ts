import * as React from 'react'

// Keeps the keyboard in an area when the button with the focus goes away: a label that leaves the
// stage while the reader zooms. The browser would give the focus to the page, and React sends no
// blur for a button it unmounts. The area itself gets it. Returns the handlers for the area.
function useKeptFocus(areaRef: React.RefObject<HTMLElement | null>) {
	const focusedRef = React.useRef<Element>(undefined)

	function handleFocus(event: React.FocusEvent) {
		focusedRef.current = event.target
	}

	function handleBlur() {
		focusedRef.current = undefined
	}

	// After every render, for any of them can take the button away.
	React.useLayoutEffect(() => {
		if (!focusedRef.current || focusedRef.current.isConnected) return
		focusedRef.current = undefined
		if (document.activeElement === document.body) areaRef.current?.focus({ preventScroll: true })
	})

	return { onFocus: handleFocus, onBlur: handleBlur }
}

export { useKeptFocus }
