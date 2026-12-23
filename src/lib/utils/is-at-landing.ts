// A heading reached by its anchor lands 24px below the top edge (`scroll-mt-6`).
const LANDING_ZONE = 32

interface Landing {
	// Distance of the heading from the top edge of the viewport.
	readonly top: number
	readonly viewportHeight: number
	// How far the page can still be scrolled.
	readonly remaining: number
}

// Whether a heading is where a jump to it ends: at the top edge, or anywhere in view
// at the end of the page, where it can't scroll up further.
export function isAtLanding({ top, viewportHeight, remaining }: Landing): boolean {
	return top >= 0 && top < (remaining < 1 ? viewportHeight : LANDING_ZONE)
}
