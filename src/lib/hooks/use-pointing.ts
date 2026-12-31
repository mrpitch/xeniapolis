import * as React from 'react'

// Starts to point at something and returns what ends it.
type StartPointing = () => (() => void) | undefined

// The handlers of a button that points at something while the pointer or the focus is on it
// (issue #371). It ends when the button goes away too: a label that leaves the stage, or a word
// whose text is folded, gets no leave and no blur from React.
// A finger points at nothing: it is gone from the button before the reader sees what it did, and
// some browsers leave the focus there. A tap chooses the button instead (issue #374).
function usePointing(onStart: StartPointing) {
	const endRef = React.useRef<() => void>(undefined)
	const isTouchedRef = React.useRef(false)

	function handleStart() {
		endRef.current = onStart()
	}

	function handleEnd() {
		endRef.current?.()
		endRef.current = undefined
	}

	function handlePointerEnter(event: React.PointerEvent) {
		if (event.pointerType !== 'touch') handleStart()
	}

	function handlePointerDown(event: React.PointerEvent) {
		isTouchedRef.current = event.pointerType === 'touch'
	}

	// After a tap the focus can still come from the keyboard, which the browser makes visible.
	function handleFocus({ currentTarget }: React.FocusEvent) {
		if (!isTouchedRef.current || currentTarget.matches(':focus-visible')) handleStart()
	}

	React.useEffect(() => () => endRef.current?.(), [])

	return {
		onPointerEnter: handlePointerEnter,
		onPointerLeave: handleEnd,
		onPointerDown: handlePointerDown,
		onFocus: handleFocus,
		onBlur: handleEnd,
	}
}

export { usePointing }
