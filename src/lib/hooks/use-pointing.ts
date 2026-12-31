import * as React from 'react'

// Starts to point at something and returns what ends it.
type StartPointing = () => (() => void) | undefined

// The handlers of a button that points at something while the pointer or the focus is on it
// (issue #371). It ends when the button goes away too: a label that leaves the stage, or a word
// whose text is folded, gets no leave and no blur from React.
function usePointing(onStart: StartPointing) {
	const endRef = React.useRef<() => void>(undefined)

	function handleStart() {
		endRef.current = onStart()
	}

	function handleEnd() {
		endRef.current?.()
		endRef.current = undefined
	}

	React.useEffect(() => () => endRef.current?.(), [])

	return {
		onPointerEnter: handleStart,
		onPointerLeave: handleEnd,
		onFocus: handleStart,
		onBlur: handleEnd,
	}
}

export { usePointing }
