import * as React from 'react'

// Where the keys belong to what has the focus: a field, or something open over the page.
const KEEPS_KEYS =
	'input, textarea, select, [contenteditable], [role="dialog"], [role="menu"], [role="listbox"]'

const STEPS: Record<string, -1 | 1> = { ArrowLeft: -1, ArrowRight: 1 }

// The way an arrow key steps through a Lesegang; undefined for any other key, and with a
// modifier, which leaves the key to the browser or, with Shift, to the stage.
function stepOf({
	key,
	altKey,
	ctrlKey,
	metaKey,
	shiftKey,
}: Pick<KeyboardEvent, 'key' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey'>) {
	return altKey || ctrlKey || metaKey || shiftKey ? undefined : STEPS[key]
}

// Steps with the left and the right arrow key wherever the focus is (issue #368). A control
// that has handled the key itself, such as a group of buttons that moves its focus with it,
// keeps it: its other buttons can't be reached in another way.
function useStepKeys(onStep: ((step: -1 | 1) => void) | undefined) {
	const isOn = onStep !== undefined
	const handleKeyDown = React.useEffectEvent((event: KeyboardEvent) => {
		const step = stepOf(event)
		if (step === undefined || event.defaultPrevented) return
		if (event.target instanceof Element && event.target.closest(KEEPS_KEYS)) return
		event.preventDefault()
		onStep?.(step)
	})

	React.useEffect(() => {
		if (!isOn) return
		function handleWindowKeyDown(event: KeyboardEvent) {
			handleKeyDown(event)
		}
		window.addEventListener('keydown', handleWindowKeyDown)
		return () => window.removeEventListener('keydown', handleWindowKeyDown)
	}, [isOn])
}

export { stepOf, useStepKeys }
