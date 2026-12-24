import { isAtLanding } from './is-at-landing'

interface HeadingPosition {
	readonly id: string
	// Distance from the top edge of the viewport.
	readonly top: number
}

interface ScrollState {
	readonly viewportHeight: number
	// The distance from the top edge at which a jump to a heading stops.
	readonly landingOffset: number
	// How far the page is scrolled, and how far it still can be.
	readonly scrolled: number
	readonly remaining: number
	// The heading just jumped to, until the reader scrolls away from it.
	readonly targetId?: string
}

// The heading a reader is at: the last one above a line across the viewport, or the
// first if none is. The line is a quarter down. The last headings can't scroll up to
// it, so towards the end of the page the line moves down to meet them, and each one
// gets its turn.
//
// The heading just jumped to wins over one right below it, and at the end of the
// page wherever it is in view.
export function findCurrentHeading(
	headings: readonly HeadingPosition[],
	{ viewportHeight, landingOffset, scrolled, remaining, targetId }: ScrollState,
): string | undefined {
	const target = headings.find(({ id }) => id === targetId)
	if (target && isAtLanding({ top: target.top, landingOffset, viewportHeight, remaining }))
		return target.id

	const travel = viewportHeight * 0.75
	// On a page that scrolls less than that, the line starts to move at the top.
	const stretch = Math.min(travel, scrolled + remaining)
	const progress = stretch < 1 ? 0 : Math.max(0, 1 - remaining / stretch)
	const line = viewportHeight / 4 + travel * progress
	return (headings.findLast(({ top }) => top < line) ?? headings[0])?.id
}
