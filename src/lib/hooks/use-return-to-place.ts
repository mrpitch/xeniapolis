import { useEffect } from 'react'

import { returnToPlace } from '@/lib/reading-place'

// Brings the reader back to where they jumped from, on the page at `pageUrl`: when it
// is rendered again after another page, and when Back stays on it.
export function useReturnToPlace(pageUrl: string | undefined) {
	useEffect(() => {
		let frame = 0

		function handlePopState() {
			// Back to another page: that one returns to its own place once it is rendered.
			if (window.location.pathname !== pageUrl) return
			// After the browser has scrolled to the heading of the hash.
			frame = requestAnimationFrame(returnToPlace)
		}

		handlePopState()
		window.addEventListener('popstate', handlePopState)
		return () => {
			cancelAnimationFrame(frame)
			window.removeEventListener('popstate', handlePopState)
		}
	}, [pageUrl])
}
