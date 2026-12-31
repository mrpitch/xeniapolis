import * as React from 'react'

// Starts to point at something and returns what ends it.
type StartPointing = () => (() => void) | undefined

// The handlers of a button that points at something while the pointer or the focus is on it
// (issue #371). It ends when the button goes away too: a label that leaves the stage, or a word
// whose text is folded, gets no leave and no blur from React.
// The pointer and the focus each point on their own, so one can go while the other stays.
// A finger points at nothing: it is gone from the button before the reader sees what it did. A tap
// chooses the button instead (issue #374). A tap or a click can leave the focus on the button, which
// doesn't point either.
function usePointing(onStart: StartPointing) {
	const endsRef = React.useRef<{ pointer?: () => void; focus?: () => void }>({})
	const isPressedRef = React.useRef(false)

	function start(by: 'pointer' | 'focus') {
		end(by)
		endsRef.current[by] = onStart()
	}

	function end(by: 'pointer' | 'focus') {
		endsRef.current[by]?.()
		endsRef.current[by] = undefined
	}

	function handlePointerEnter(event: React.PointerEvent) {
		if (event.pointerType !== 'touch') start('pointer')
	}

	function handlePointerLeave() {
		end('pointer')
	}

	function handlePointerDown() {
		isPressedRef.current = true
	}

	// After a tap the focus can still come from the keyboard, which the browser makes visible.
	function handleFocus({ currentTarget }: React.FocusEvent) {
		if (!isPressedRef.current || currentTarget.matches(':focus-visible')) start('focus')
	}

	function handleBlur() {
		isPressedRef.current = false
		end('focus')
	}

	React.useEffect(() => {
		const ends = endsRef.current
		return () => {
			ends.pointer?.()
			ends.focus?.()
		}
	}, [])

	return {
		onPointerEnter: handlePointerEnter,
		onPointerLeave: handlePointerLeave,
		onPointerDown: handlePointerDown,
		onFocus: handleFocus,
		onBlur: handleBlur,
	}
}

export { usePointing }
