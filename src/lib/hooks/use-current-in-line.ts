import * as React from 'react'

// Keeps the current item of a line that scrolls sideways in its middle, or as near as the line
// goes: at first, when `current` changes, and when the line gets another width, such as after it
// was hidden. The page stays where it is, which `scrollIntoView` would not leave alone.
function useCurrentInLine<Line extends HTMLElement>(current?: unknown) {
	const lineRef = React.useRef<Line>(null)

	React.useEffect(() => {
		const line = lineRef.current
		if (!line) return
		let lastWidth: number | undefined

		// The observer reports once at the start, so this needs no call of its own.
		const observer = new ResizeObserver(() => {
			const item = line.querySelector('[aria-current]')
			if (!item || line.clientWidth === lastWidth) return
			lastWidth = line.clientWidth
			const [frame, box] = [line.getBoundingClientRect(), item.getBoundingClientRect()]
			line.scrollLeft += box.left + box.width / 2 - (frame.left + frame.width / 2)
		})
		observer.observe(line)
		return () => observer.disconnect()
	}, [current])

	return lineRef
}

export { useCurrentInLine }
