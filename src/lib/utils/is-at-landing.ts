// How far from its landing a heading may be and still count as just jumped to.
const TOLERANCE = 8

interface Landing {
	// Distance of the heading from the top edge of the viewport.
	readonly top: number
	// The distance at which a jump to it stops: its scroll margin.
	readonly landingOffset: number
	readonly viewportHeight: number
	// How far the page can still be scrolled.
	readonly remaining: number
}

// Whether a heading is where a jump to it ends: at the top edge, or anywhere in view
// at the end of the page, where it can't scroll up further.
export function isAtLanding({ top, landingOffset, viewportHeight, remaining }: Landing): boolean {
	return top >= 0 && top < (remaining < 1 ? viewportHeight : landingOffset + TOLERANCE)
}
