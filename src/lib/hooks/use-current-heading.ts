import { useEffect, useEffectEvent, useRef, useState } from 'react'

import { findCurrentHeading } from '@/lib/utils/find-current-heading'
import { isAtLanding } from '@/lib/utils/is-at-landing'

interface CurrentHeading {
	readonly currentId: string | undefined
	// Reports a jump to a heading of this page. One at the end of the page may already
	// be in view: then nothing scrolls, and only the click tells.
	readonly jumpTo: (id: string) => void
}

// The heading the reader is at, followed while the page scrolls; until the page has
// run its script it is the first. `onBeforeChange` runs with the next heading while the old one is still rendered.
export function useCurrentHeading(
	headingIds: readonly string[],
	onBeforeChange?: (nextId: string | undefined) => void,
): CurrentHeading {
	// The last jump to a heading. It is over once the reader scrolls away from where it
	// landed; the address keeps naming the heading long after that.
	const jumpRef = useRef({ hash: '', isOver: false })
	const [currentId, setCurrentId] = useState<string | undefined>(headingIds[0])
	const idList = headingIds.join(' ')
	const announceChange = useEffectEvent((nextId: string | undefined) => onBeforeChange?.(nextId))

	useEffect(() => {
		const headings = idList.split(' ').flatMap((id) => document.getElementById(id) ?? [])

		function handleMove() {
			const { innerHeight, scrollY, location } = window
			const positions = headings.map((heading) => ({
				id: heading.id,
				top: heading.getBoundingClientRect().top,
			}))
			const [first] = headings
			const scroll = {
				viewportHeight: innerHeight,
				// All of them have the same scroll margin; it changes with the breakpoint.
				landingOffset: first ? Number.parseFloat(getComputedStyle(first).scrollMarginTop) : 0,
				scrolled: scrollY,
				remaining: document.documentElement.scrollHeight - innerHeight - scrollY,
			}
			if (jumpRef.current.hash !== location.hash) {
				jumpRef.current = { hash: location.hash, isOver: false }
			}
			const jump = jumpRef.current
			const targetId = jump.isOver ? undefined : jump.hash.slice(1)
			const nextId = findCurrentHeading(positions, { ...scroll, targetId })
			announceChange(nextId)
			setCurrentId(nextId)
			return { target: positions.find(({ id }) => id === targetId), scroll }
		}

		// Only scrolling ends a jump: a resize also moves the text, but not the reader.
		function handleScroll() {
			const { target, scroll } = handleMove()
			if (target && !isAtLanding({ ...scroll, top: target.top })) jumpRef.current.isOver = true
		}

		// Reports once at the start, then whenever the text gets longer or shorter.
		const observer = new ResizeObserver(handleMove)
		observer.observe(document.body)
		window.addEventListener('scroll', handleScroll, { passive: true })
		window.addEventListener('resize', handleMove)
		window.addEventListener('hashchange', handleMove)
		return () => {
			observer.disconnect()
			window.removeEventListener('scroll', handleScroll)
			window.removeEventListener('resize', handleMove)
			window.removeEventListener('hashchange', handleMove)
		}
	}, [idList])

	function jumpTo(id: string) {
		jumpRef.current = { hash: `#${id}`, isOver: false }
		setCurrentId(id)
	}

	return { currentId, jumpTo }
}
