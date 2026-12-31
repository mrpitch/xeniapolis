import type { Box, Size } from '@/lib/picture-zoom'

// Closer than this, in pixels of the sheet, the view is at the edge: the sums of the zoom are
// rarely exact.
const EDGE = 0.5

// The corner of the stage the plan (blatt-plan.tsx) lies in while this part of the sheet is in
// view.
function planCorner({ x, y, width, height }: Box, sheet: Size): 'top' | 'bottom' {
	return x + width > sheet.width - EDGE && y + height > sheet.height - EDGE ? 'top' : 'bottom'
}

// The box of the plan once this part of the sheet is in view, from the box it has now: it keeps
// its distance from the edge of the stage in both corners.
function planBox(box: Box, stage: Size, visible: Box, sheet: Size): Box {
	const opposite = stage.height - box.y - box.height
	const [near, far] = [Math.min(box.y, opposite), Math.max(box.y, opposite)]
	return { ...box, y: planCorner(visible, sheet) === 'top' ? near : far }
}

export { planBox, planCorner }
