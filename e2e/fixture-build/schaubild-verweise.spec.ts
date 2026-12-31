import { expect, type Page, test } from 'playwright/test'

import { runAxe } from '../run-axe'

// The Verweise between "Abbildung 1" and "Der Hammer im Plan" (issue #367): "Das Haus" and "Am
// steilen Hang" stand on both. "Der Keller" stands only on the plan and on a Draft.
const SCHAUBILDER = '/atelier-fuer-innovationen/haus-am-hang/schaubilder'
const PLAN = `${SCHAUBILDER}/abbildung-1-der-gro-e-plan`
const HAMMER = `${SCHAUBILDER}/der-hammer-im-plan`

const stage = (page: Page) => page.locator('[data-slot="buehne"]')
// The drawing on the stage, not the one in the plan (issue #363).
const drawing = (page: Page) => stage(page).getByRole('img')
const toggle = (page: Page) => page.getByRole('button', { name: 'Verweise (2)', exact: true })
const marks = (page: Page) => page.locator('[data-slot="verweis-marken"]').getByRole('button')
const mark = (page: Page, text: string) =>
	stage(page).getByRole('button', { name: `Verweis: ${text}`, exact: true })
const card = (page: Page) => page.getByRole('complementary', { name: 'Lesekarte' })
const targets = (page: Page) => card(page).locator('[data-slot="verweis-ziele"]')

async function open(page: Page, path = PLAN) {
	await page.goto(path)
	await expect(stage(page)).toHaveAttribute('tabindex', '0')
}

async function openVerweise(page: Page, path = PLAN) {
	await open(page, path)
	await toggle(page).click()
	await expect(card(page)).toBeVisible()
}

// How far the outline of a label lies from its form, and whether the whole form is on the stage
// and nothing that lies there covers it.
function placeOf(page: Page, text: string, nodeId: string) {
	return page.evaluate(
		([name, id]) => {
			function boxOf(selector: string) {
				const box = document.querySelector(selector)?.getBoundingClientRect()
				if (!box) throw new Error(`no ${selector}`)
				return box
			}
			const outline = boxOf(`[aria-label="Verweis: ${name}"] > span`)
			const form = boxOf(`[data-slot="buehne"] [role="img"] [data-node="${id}"] path`)
			const area = boxOf('[data-slot="buehne"]')
			const cards = ['legende', 'blatt-plan'].map((slot) => boxOf(`[data-slot="${slot}"] > div`))
			return {
				distance: Math.max(
					Math.abs(outline.left - form.left),
					Math.abs(outline.top - form.top),
					Math.abs(outline.right - form.right),
					Math.abs(outline.bottom - form.bottom),
				),
				isInView:
					form.left >= area.left &&
					form.top >= area.top &&
					form.right <= area.right &&
					form.bottom <= area.bottom &&
					cards.every(
						(card) =>
							form.left >= card.right ||
							form.right <= card.left ||
							form.top >= card.bottom ||
							form.bottom <= card.top,
					),
			}
		},
		[text, nodeId],
	)
}

test('the switch outlines exactly the labels that stand on another Schaubild too', async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await open(page)
	await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false')
	await expect(marks(page)).toHaveCount(0)
	await expect(card(page)).toHaveCount(0)

	await toggle(page).click()
	await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true')
	await expect(marks(page)).toHaveCount(2)
	await expect
		.poll(async () => (await placeOf(page, 'Das Haus', 'haus')).distance)
		.toBeLessThan(2.5)
	await expect(mark(page, 'Am steilen Hang')).toBeVisible()
	await expect(mark(page, 'Der Keller')).toHaveCount(0)

	await toggle(page).click()
	await expect(marks(page)).toHaveCount(0)
	await expect(card(page)).toHaveCount(0)
})

test('a click on an outlined label lists where it stands, and a second one releases it', async ({
	page,
}) => {
	await openVerweise(page)
	await mark(page, 'Das Haus').click()
	await expect(mark(page, 'Das Haus')).toHaveAttribute('aria-pressed', 'true')
	await expect(targets(page)).toContainText('„Das Haus“ steht auch auf:')
	// The Draft that carries it, too, is not in the release.
	await expect(targets(page).getByRole('link')).toHaveText(['Der Hammer im Plan'])

	await mark(page, 'Das Haus').click()
	await expect(mark(page, 'Das Haus')).toHaveAttribute('aria-pressed', 'false')
	await expect(targets(page)).toHaveCount(0)
})

test('following a label arrives on the other Schaubild with it in view and marked', async ({
	page,
}) => {
	await openVerweise(page)
	await mark(page, 'Das Haus').click()
	await targets(page).getByRole('link', { name: 'Der Hammer im Plan' }).click()

	await expect(page).toHaveURL(`${HAMMER}#verweis-dashaus`)
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Der Hammer im Plan')
	await expect(mark(page, 'Das Haus')).toHaveAttribute('aria-pressed', 'true')
	// Too small to read on the whole sheet, so the stage has zoomed in.
	await expect(drawing(page).getByText('Das Haus')).toBeVisible()
	await expect(page.locator('[data-slot="zoomstufe"]')).toHaveText(/^\d+\u00a0%$/)
	await expect.poll(async () => (await placeOf(page, 'Das Haus', 'haus-dort')).isInView).toBe(true)
	expect((await placeOf(page, 'Das Haus', 'haus-dort')).distance).toBeLessThan(2.5)

	await targets(page).getByRole('link', { name: 'Abbildung 1 Der große Plan' }).click()
	await expect(page).toHaveURL(`${PLAN}#verweis-dashaus`)
	await expect(mark(page, 'Das Haus')).toHaveAttribute('aria-pressed', 'true')
})

test('a picked label stands in the address, and Back restores it', async ({ page }) => {
	await openVerweise(page)
	await mark(page, 'Das Haus').click()
	await expect(page).toHaveURL(`${PLAN}#verweis-dashaus`)
	await targets(page).getByRole('link', { name: 'Der Hammer im Plan' }).click()
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Der Hammer im Plan')
	await page.goBack()
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Abbildung 1 Der große Plan')
	await expect(page).toHaveURL(`${PLAN}#verweis-dashaus`)
	await expect(mark(page, 'Das Haus')).toHaveAttribute('aria-pressed', 'true')

	await toggle(page).click()
	await expect(page).toHaveURL(PLAN)
	await expect(marks(page)).toHaveCount(0)
})

test('at a Blickpunkt the address has the picked label beside it', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await open(page, `${HAMMER}#blickpunkt-1`)
	await toggle(page).click()
	await card(page).getByRole('button', { name: 'Das Haus' }).click()
	await expect(page).toHaveURL(`${HAMMER}#blickpunkt-1&verweis-dashaus`)
	await page.reload()
	await expect(mark(page, 'Das Haus')).toHaveAttribute('aria-pressed', 'true')
	await expect(targets(page).getByRole('link')).toHaveAttribute(
		'href',
		`${PLAN}?von=der-hammer-im-plan&von-blickpunkt=1#verweis-dashaus`,
	)
	await card(page).getByRole('button', { name: 'Das Haus' }).click()
	await expect(page).toHaveURL(`${HAMMER}#blickpunkt-1`)
})

test('an address with a label opens there, and one without that label opens the whole sheet', async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await open(page, `${HAMMER}#verweis-dashaus`)
	await expect(mark(page, 'Das Haus')).toHaveAttribute('aria-pressed', 'true')
	await expect.poll(async () => (await placeOf(page, 'Das Haus', 'haus-dort')).isInView).toBe(true)

	await page.goto('about:blank')
	await open(page, `${HAMMER}#verweis-dergarten`)
	await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false')
	await expect(page.locator('[data-slot="zoomstufe"]')).toHaveText('Eingepasst')
})

// "Das Haus" lies in the corner of its sheet under the legend, "Am steilen Hang:" in the one
// under the plan, and the sheet stops at its edges.
for (const [width, height] of [
	[390, 844],
	[1440, 900],
]) {
	test(`a followed label in a corner of its sheet is covered by nothing, ${width}px`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height })
		await open(page, `${HAMMER}#verweis-dashaus`)
		await expect(drawing(page).getByText('Das Haus')).toBeVisible()
		await expect
			.poll(async () => (await placeOf(page, 'Das Haus', 'haus-dort')).isInView)
			.toBe(true)

		await page.evaluate(() => {
			location.hash = 'verweis-amsteilenhang'
		})
		await expect(page.locator('[data-slot="zoomstufe"]')).toHaveText(/^\d+\u00a0%$/)
		await expect
			.poll(async () => (await placeOf(page, 'Am steilen Hang:', 'hang-dort')).isInView)
			.toBe(true)

		// The way back to the whole sheet takes the sheet to its place again.
		await page.getByRole('button', { name: 'Einpassen', exact: true }).click()
		await expect(page.locator('[data-slot="zoomstufe"]')).toHaveText('Eingepasst')
	})
}

test('another label in the address of the same Schaubild leads there, even after a choice', async ({
	page,
}) => {
	await open(page, `${HAMMER}#verweis-dashaus`)
	await toggle(page).click()
	await expect(marks(page)).toHaveCount(0)
	await page.evaluate(() => {
		location.hash = 'verweis-amsteilenhang'
	})
	await expect(targets(page)).toContainText('„Am steilen Hang:“ steht auch auf:')
})

test('of a label that stands on the sheet twice, the clicked one comes into view', async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await openVerweise(page, HAMMER)
	const twins = mark(page, 'Am steilen Hang:')
	await expect(twins).toHaveCount(2)
	await twins.nth(1).click()
	await expect(page.locator('[data-slot="zoomstufe"]')).toHaveText(/^\d+\u00a0%$/)
	await expect(drawing(page).locator('[data-node="hang-unten"] path')).toBeInViewport({ ratio: 1 })
	await expect(drawing(page).locator('[data-node="hang-dort"] path')).not.toBeInViewport()
})

test('with one of the two picked, the other one moves the view there, and only then is it released', async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await openVerweise(page, HAMMER)
	const twins = mark(page, 'Am steilen Hang:')
	await twins.nth(1).press('Enter')
	await expect(drawing(page).locator('[data-node="hang-unten"] path')).toBeInViewport({ ratio: 1 })
	await page.getByRole('button', { name: 'Einpassen', exact: true }).click()
	await twins.nth(0).press('Enter')
	await expect(targets(page)).toBeVisible()
	await expect(drawing(page).locator('[data-node="hang-dort"] path')).toBeInViewport({ ratio: 1 })
	await expect(drawing(page).locator('[data-node="hang-unten"] path')).not.toBeInViewport()

	await twins.nth(0).press('Enter')
	await expect(targets(page)).toHaveCount(0)
})

test('the related Schaubilder and their shared labels are there by the keyboard alone', async ({
	page,
}) => {
	await open(page)
	await toggle(page).focus()
	await page.keyboard.press('Enter')
	const list = card(page).getByRole('region', { name: 'Verwandte Schaubilder' })
	await expect(list.getByRole('link')).toHaveText(['Der Hammer im Plan'])
	await expect(list.getByRole('button')).toHaveText(['Am steilen Hang', 'Das Haus'])

	await list.getByRole('button', { name: 'Am steilen Hang' }).focus()
	await page.keyboard.press('Space')
	await expect(mark(page, 'Am steilen Hang')).toHaveAttribute('aria-pressed', 'true')
	await expect(targets(page).getByRole('link')).toHaveAttribute(
		'href',
		`${HAMMER}#verweis-amsteilenhang`,
	)
	await page.keyboard.press('Shift+Tab')
	await expect(list.getByRole('link')).toBeFocused()
	await page.keyboard.press('Shift+Tab')
	await expect(targets(page).getByRole('link')).toBeFocused()
	await page.keyboard.press('Enter')
	await expect(page).toHaveURL(`${HAMMER}#verweis-amsteilenhang`)
})

test('a drag that starts on a label moves the sheet and picks nothing', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await openVerweise(page)
	await page.getByRole('button', { name: 'Vergrößern', exact: true }).click()
	await page.getByRole('button', { name: 'Vergrößern', exact: true }).click()
	const box = await mark(page, 'Das Haus').boundingBox()
	const area = await stage(page).boundingBox()
	if (!box || !area) throw new Error('no box')
	const x = Math.max(box.x, area.x) + 60
	const y = box.y + box.height / 2
	await page.mouse.move(x, y)
	await page.mouse.down()
	await page.mouse.move(x + 50, y - 30, { steps: 5 })
	await page.mouse.up()
	await expect
		.poll(async () => ((await mark(page, 'Das Haus').boundingBox())?.x ?? 0) - box.x)
		.toBeCloseTo(50, 0)
	await expect(mark(page, 'Das Haus')).toHaveAttribute('aria-pressed', 'false')

	// Released, the pointer drags no more.
	await page.mouse.move(x + 150, y)
	expect(((await mark(page, 'Das Haus').boundingBox())?.x ?? 0) - box.x).toBeCloseTo(50, 0)
})

test('a list longer than the stage scrolls in its card, not the page', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await openVerweise(page)
	// As long as the list of Abbildung 5-3; the fixture has only two labels.
	await page.addStyleTag({ content: '[data-slot="verweis-liste"] { min-height: 1400px }' })
	const [pageOverflow, cardOverflow] = await page.evaluate(() =>
		[document.documentElement, document.querySelector('[data-slot="verweis-karte"] > div')].map(
			(element) => (element ? element.scrollHeight - element.clientHeight : undefined),
		),
	)
	expect(pageOverflow).toBe(0)
	expect(cardOverflow).toBeGreaterThan(0)
})

test('the outlines stand on the original drawing too', async ({ page }) => {
	await openVerweise(page)
	await page.getByRole('button', { name: 'Original', exact: true }).click()
	await expect(marks(page)).toHaveCount(2)
})

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false })

	test('there is no switch, and the tabs still say how many labels are shared', async ({
		page,
	}) => {
		await page.goto(PLAN)
		await expect(toggle(page)).toHaveCount(0)
		await expect(
			page.getByRole('navigation', { name: 'Zusammengehörige Schaubilder' }),
		).toContainText('2\u00a0Verweise')
	})
})

// "Der Hammer im Plan" has a Lesegang as well (issue #368), whose card lies on a wide stage.
test('with a Lesegang, a label comes into view clear of its card, and a step releases it', async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	const karte = page.locator('[data-slot="lesekarte"]')
	await open(page, `${HAMMER}#verweis-dashaus`)
	await expect(mark(page, 'Das Haus')).toHaveAttribute('aria-pressed', 'true')

	await page.keyboard.press('ArrowRight')
	await expect(page).toHaveURL(`${HAMMER}#blickpunkt-1`)
	await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true')
	await expect(targets(page)).toHaveCount(0)

	// The second one lies in the bottom left corner of the sheet, where the card is.
	await page.getByRole('button', { name: 'Einpassen', exact: true }).click()
	await mark(page, 'Am steilen Hang:').nth(1).press('Enter')
	await expect(targets(page)).toBeVisible()
	await expect
		.poll(async () => {
			const form = await drawing(page)
				.locator('[data-node="hang-unten"] path')
				.first()
				.boundingBox()
			const card = await karte.boundingBox()
			const area = await stage(page).boundingBox()
			if (!form || !card || !area) return false
			const isOnStage = form.x >= area.x && form.y + form.height <= area.y + area.height
			return isOnStage && (form.y + form.height <= card.y || form.x >= card.x + card.width)
		})
		.toBe(true)
})

test('in a narrow window the Verweise take the place of the Lesegang until they are off', async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 })
	const karte = page.locator('[data-slot="lesekarte"]')
	await open(page, HAMMER)
	await expect(karte).toBeVisible()
	await toggle(page).click()
	await expect(karte).toBeHidden()
	await expect(card(page)).toBeInViewport({ ratio: 1 })
	await toggle(page).click()
	await expect(karte).toBeVisible()
})

test('in a narrow window the arrow keys move the sheet while the Verweise hide the Lesegang', async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await open(page, HAMMER)
	await toggle(page).click()
	await stage(page).focus()
	for (let step = 0; step < 3; step++) await page.keyboard.press('+')
	const zoomed = (await drawing(page).getAttribute('viewBox')) ?? ''
	await page.keyboard.press('ArrowRight')
	await expect(drawing(page)).not.toHaveAttribute('viewBox', zoomed)
	await expect(page).toHaveURL(HAMMER)

	await toggle(page).click()
	await page.keyboard.press('ArrowRight')
	await expect(page).toHaveURL(`${HAMMER}#blickpunkt-1`)
})

for (const colorScheme of ['light', 'dark'] as const) {
	for (const width of [390, 1440]) {
		test(`axe finds no violations with the Verweise, ${colorScheme}, ${width}px`, async ({
			page,
		}) => {
			// Without motion, a scan never meets a colour halfway to the next one.
			await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
			await page.setViewportSize({ width, height: 900 })
			for (const path of [PLAN, HAMMER]) {
				await openVerweise(page, path)
				expect(await runAxe(page, 'html'), path).toEqual([])
				await card(page).getByRole('button', { name: 'Das Haus' }).click()
				await expect(targets(page)).toBeVisible()
				expect(await runAxe(page, 'html'), `${path}, picked`).toEqual([])
			}
			expect(
				await page.evaluate(
					() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
				),
			).toBe(0)
		})
	}
}
