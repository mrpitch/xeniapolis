// One step makes the words of a form 8 % smaller; the last leaves about a
// third of their size. Abbildung 5-3 needs five.
const STEP = 0.92
const MAX_STEPS = 12

// The author pushed some words into place with blank lines, far more than the form has room
// for. Words that would need more steps than this lose those lines first.
const STEPS_WITH_BLANK_LINES = 4

const fitted = new WeakSet<Element>()

// The part of a line's height above and below its letters.
const LINE_MARGIN = 0.2

// The lines a run of words takes on the screen, without the blanks around it: those may stick
// out, for nobody sees them.
function lettersOf(run: HTMLElement): DOMRect[] {
	const letters = run.firstChild
	const words = run.textContent.trim()
	if (!letters || words === '') return []
	const start = run.textContent.indexOf(words)
	const range = document.createRange()
	range.setStart(letters, start)
	range.setEnd(letters, start + words.length)
	return [...range.getClientRects()]
}

// Whether a corner of a line of words lies outside the outline of their form.
function isCrossingOutline(box: HTMLElement): boolean {
	const outline = box.closest('[data-node]')?.querySelector('path')
	const toOutline = outline?.getScreenCTM()?.inverse()
	if (!outline || !toOutline) return false
	return [...box.querySelectorAll('span')]
		.flatMap(lettersOf)
		.some(({ left, right, top, bottom, height }) =>
			[left, right].some((x) =>
				[top + height * LINE_MARGIN, bottom - height * LINE_MARGIN].some(
					(y) => !outline.isPointInFill(new DOMPoint(x, y).matrixTransform(toOutline)),
				),
			),
		)
}

// Most forms fill less than their box, an arrow much less, so their outline counts too.
function isOverflowing(box: HTMLElement): boolean {
	return (
		box.scrollHeight > box.clientHeight ||
		box.scrollWidth > box.clientWidth ||
		(box.dataset.fit === 'outline' && isCrossingOutline(box))
	)
}

function setSteps(box: HTMLElement, steps: number): void {
	box.style.setProperty('--fit', String(STEP ** steps))
}

// Gives each box the fewest steps that make its words fit, or all of them. Every round
// measures all boxes together and halves what is left to try, so a sheet with hundreds of
// forms is laid out a few times and not hundreds of times.
function findSteps(boxes: readonly HTMLElement[], maxSteps: number): void {
	const searches = boxes
		.filter(isOverflowing)
		.map((box) => ({ box, tooFew: 0, enough: maxSteps, tried: 0 }))
	let open = searches
	while (open.length > 0) {
		for (const search of open) {
			search.tried = Math.floor((search.tooFew + search.enough) / 2)
			setSteps(search.box, search.tried)
		}
		const results = open.map(({ box }) => isOverflowing(box))
		open.forEach((search, index) => {
			if (results[index]) search.tooFew = search.tried
			else search.enough = search.tried
		})
		open = open.filter(({ tooFew, enough }) => enough - tooFew > 1)
	}
	for (const { box, enough } of searches) setSteps(box, enough)
}

// The browser gives the box around a turned line and not its corners. So the nodes stand
// upright while `measure` runs, and turn back before the browser paints.
function withoutRotation(boxes: readonly HTMLElement[], measure: () => void): void {
	const turned = boxes.flatMap((box) => {
		const node = box.closest('[data-node]')
		const transform = node?.getAttribute('transform')
		return node && transform?.includes('rotate') ? [{ node, transform }] : []
	})
	for (const { node, transform } of turned) {
		node.setAttribute('transform', transform.replace(/rotate\([^)]*\)/, ''))
	}
	try {
		measure()
	} finally {
		for (const { node, transform } of turned) node.setAttribute('transform', transform)
	}
}

// Sets the words of a Kartei drawing smaller until they fit their form (issue #361). Words
// that were fitted before are left alone, unless `again` says that their widths have changed.
function fitWords(sheet: Element, { again = false } = {}): void {
	const boxes = [...sheet.querySelectorAll<HTMLElement>('[data-fit]')].filter(
		(box) => again || !fitted.has(box),
	)
	for (const box of boxes) {
		fitted.add(box)
		box.style.removeProperty('--fit')
		box.style.removeProperty('--blank-line')
	}
	withoutRotation(boxes, () => {
		findSteps(boxes, STEPS_WITH_BLANK_LINES)

		const crowded = boxes.filter(isOverflowing)
		for (const box of crowded) {
			box.style.removeProperty('--fit')
			box.style.setProperty('--blank-line', '0')
		}
		findSteps(crowded, MAX_STEPS)
	})
}

export { fitWords }
