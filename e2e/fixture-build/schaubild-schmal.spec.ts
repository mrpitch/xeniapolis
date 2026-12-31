import { expect, type Locator, type Page, test } from 'playwright/test'

import { runAxe } from '../run-axe'

// A Schaubild on a phone (issue #374): the card is a sheet along the bottom edge, the picture stands
// above it with nothing on it, and a tap does what the pointer does elsewhere.
const BANK = '/atelier-fuer-innovationen/die-bank/schaubilder/abbildung-1-die-bank-im-park'
const HAMMER = '/atelier-fuer-innovationen/haus-am-hang/schaubilder/der-hammer-im-plan'
const PLAN = '/atelier-fuer-innovationen/haus-am-hang/schaubilder/abbildung-1-der-gro-e-plan'

// The view is where it leads at once.
test.use({
	contextOptions: { reducedMotion: 'reduce' },
	hasTouch: true,
	viewport: { width: 390, height: 844 },
})

const stage = (page: Page) => page.locator('[data-slot="buehne"]')
const drawing = (page: Page) => stage(page).getByRole('img')
const card = (page: Page) => page.locator('[data-slot="lesekarte"]')
const verweise = (page: Page) => page.locator('[data-slot="verweis-karte"]')
const button = (page: Page, name: string | RegExp) =>
	page.getByRole('main').getByRole('button', { name, exact: true })
const word = (page: Page, text: string) =>
	card(page).locator('[data-slot="wort"]').getByText(text, { exact: true })
const label = (page: Page, text: string) => stage(page).getByRole('button', { name: text })
const light = (page: Page) => stage(page).locator('[data-slot="beschriftung-licht"]')

async function open(page: Page, path: string) {
	await page.goto(path)
	await expect(stage(page)).toHaveAttribute('tabindex', '0')
}

async function boxOf(locator: Locator) {
	const box = await locator.boundingBox()
	if (!box) throw new Error('no box')
	return { ...box, right: box.x + box.width, bottom: box.y + box.height }
}

async function middleOf(locator: Locator) {
	const { x, y, width, height } = await boxOf(locator)
	return { x: x + width / 2, y: y + height / 2 }
}

// One finger that goes down, moves and leaves.
async function swipe(page: Page, from: { x: number; y: number }, by: { x: number; y: number }) {
	const session = await page.context().newCDPSession(page)
	const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', step?: number) =>
		session.send('Input.dispatchTouchEvent', {
			type,
			touchPoints:
				step === undefined ? [] : [{ x: from.x + by.x * step, y: from.y + by.y * step, id: 0 }],
		})
	await send('touchStart', 0)
	for (const step of [0.5, 1]) await send('touchMove', step)
	await send('touchEnd')
}

const pageOverflow = (page: Page) =>
	page.evaluate(() => ({
		x: document.documentElement.scrollWidth - document.documentElement.clientWidth,
		y: document.documentElement.scrollHeight - document.documentElement.clientHeight,
	}))

// Whether a node lies whole on the stage.
async function isOnStage(page: Page, node: string) {
	const area = await boxOf(stage(page))
	const form = await boxOf(drawing(page).locator(`[data-node="${node}"] path`).first())
	return (
		form.x >= area.x - 1 &&
		form.y >= area.y - 1 &&
		form.right <= area.right + 1 &&
		form.bottom <= area.bottom + 1
	)
}

for (const path of [BANK, HAMMER]) {
	test(`the card is a sheet along the bottom edge that folds, ${path}`, async ({ page }) => {
		await open(page, path)
		const [sheet, area] = [await boxOf(card(page)), await boxOf(stage(page))]
		expect(sheet).toMatchObject({ x: 0, width: 390 })
		expect(sheet.bottom).toBeCloseTo(844, 0)
		expect(area.bottom).toBeLessThanOrEqual(sheet.y)
		expect(area.height).toBeGreaterThan(192)
		expect(await pageOverflow(page)).toEqual({ x: 0, y: 0 })

		await button(page, 'Text der Lesekarte').tap()
		await expect.poll(async () => (await boxOf(card(page))).height).toBeLessThan(70)
		expect((await boxOf(card(page))).bottom).toBeCloseTo(844, 0)
		expect((await boxOf(stage(page))).height).toBeGreaterThan(area.height + 100)

		await button(page, 'Text der Lesekarte').tap()
		await expect.poll(async () => (await boxOf(stage(page))).height).toBeCloseTo(area.height, 0)
	})
}

test('the picture above the card can be zoomed and panned', async ({ page }) => {
	await open(page, `${BANK}#blickpunkt-2`)
	const viewBox = () => drawing(page).getAttribute('viewBox')
	const widthOf = async () => Number((await viewBox())?.split(' ')[2])
	const framed = await widthOf()
	await button(page, 'Vergrößern').tap()
	await expect.poll(widthOf).toBeLessThan(framed)

	const before = await viewBox()
	await swipe(page, await middleOf(stage(page)), { x: 60, y: -40 })
	await expect.poll(viewBox).not.toBe(before)
	expect(await widthOf()).toBeCloseTo(Number(before?.split(' ')[2]), 3)
	expect(await pageOverflow(page)).toEqual({ x: 0, y: 0 })

	await button(page, 'Einpassen').tap()
	await expect(page.locator('[data-slot="zoomstufe"]')).toHaveText('Eingepasst')
})

test('runs the Lesegang by tap, and the picture keeps its size', async ({ page }) => {
	await open(page, BANK)
	const { height } = await boxOf(stage(page))
	await button(page, 'Lesegang beginnen').tap()
	for (const [index, [title, node]] of [
		['Der Weg vor der Bank', 'weg'],
		['Der Brunnen', 'brunnen'],
		['Das Beet', 'beet'],
	].entries()) {
		await expect(page).toHaveURL(`${BANK}#blickpunkt-${index + 1}`)
		await expect(card(page).getByRole('heading', { name: title, exact: true })).toBeInViewport()
		await expect.poll(() => isOnStage(page, node)).toBe(true)
		expect((await boxOf(stage(page))).height).toBeCloseTo(height, 0)
		if (index < 2) await button(page, 'Nächster Blickpunkt').tap()
	}

	await button(page, 'Sätze des Werks').tap()
	await expect(card(page).locator('[aria-current="step"] blockquote')).toBeInViewport()
	expect((await boxOf(stage(page))).height).toBeCloseTo(height, 0)
	expect(await pageOverflow(page)).toEqual({ x: 0, y: 0 })
})

test('the strip of the Lesegang is one line that keeps the current one in view', async ({
	page,
}) => {
	await page.setViewportSize({ width: 200, height: 844 })
	await open(page, `${BANK}#blickpunkt-3`)
	const stops = page.locator('[data-slot="blickpunkt-leiste"] li')
	const tops = await stops.evaluateAll((items) =>
		items.map((item) => item.getBoundingClientRect().top),
	)
	expect(new Set(tops).size).toBe(1)
	await expect(stops.last()).toBeInViewport({ ratio: 1 })

	// Also after a step while the Verweise have the place of the card.
	await page.setViewportSize({ width: 390, height: 844 })
	await open(page, HAMMER)
	await page.addStyleTag({ content: '[data-slot="blickpunkt-leiste"] { width: 6rem }' })
	await button(page, /^Verweise \(/).tap()
	await expect(card(page)).toBeHidden()
	await page.evaluate(() => {
		window.location.hash = '#blickpunkt-1'
	})
	await expect(card(page)).toBeHidden()
	await button(page, /^Verweise \(/).tap()
	await expect(stops.last()).toBeInViewport({ ratio: 1 })
})

test('a tap on a word lights its label and brings it into view, a second one ends that', async ({
	page,
}) => {
	await open(page, `${BANK}#blickpunkt-1`)
	await word(page, 'Das Beet').tap()
	await expect(light(page)).toHaveAttribute('data-lit', 'beet')
	await expect.poll(() => isOnStage(page, 'beet')).toBe(true)
	await expect(word(page, 'Das Beet')).toBeInViewport({ ratio: 1 })
	await expect(card(page).locator('[data-slot="fundstellen"]')).toBeVisible()

	await word(page, 'Das Beet').tap()
	await expect(light(page)).toHaveCount(0)
})

test('a chosen label stays in view while rows open above the picture', async ({ page }) => {
	await open(page, `${HAMMER}#blickpunkt-1`)
	await word(page, 'Das Haus').tap()
	await expect.poll(() => isOnStage(page, 'haus-dort')).toBe(true)
	const { height } = await boxOf(stage(page))
	await button(page, 'Legende').tap()
	await button(page, 'Bilder').tap()
	await expect.poll(async () => (await boxOf(stage(page))).height).toBeLessThan(height - 50)
	await expect.poll(() => isOnStage(page, 'haus-dort')).toBe(true)
})

test('a tap on a label marks its word, which comes into view in the card', async ({ page }) => {
	// Low enough for the text to end below the edge.
	await page.setViewportSize({ width: 390, height: 700 })
	await open(page, `${BANK}#blickpunkt-2`)
	await button(page, 'Sätze des Werks').tap()
	await card(page)
		.getByRole('group', { name: 'Text der Lesekarte' })
		.evaluate((body) => body.parentElement?.scrollTo(0, 0))
	await label(page, 'Beschriftung: Wasser').tap()
	await expect(word(page, 'Wasser')).toHaveAttribute('aria-pressed', 'true')
	await expect(word(page, 'Wasser')).toBeInViewport({ ratio: 1 })
	await expect(light(page)).toHaveAttribute('data-lit', 'wasser')
	await expect(card(page).locator('[data-slot="fundstellen"]')).toContainText('Der Brunnen')
})

test('a label chosen beside a folded card has its word in view once the card opens', async ({
	page,
}) => {
	await open(page, `${BANK}#blickpunkt-2`)
	await button(page, 'Sätze des Werks').tap()
	await button(page, 'Text der Lesekarte').tap()
	await label(page, 'Beschriftung: Wasser').tap()
	await button(page, 'Text der Lesekarte').tap()
	await expect(word(page, 'Wasser')).toBeInViewport({ ratio: 1 })
})

test('on a low screen the card keeps room for its text beside the picture', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 664 })
	await open(page, `${HAMMER}#blickpunkt-1`)
	const text = page.locator('[data-slot="lesekarte"] > div').last()
	expect((await boxOf(text)).height).toBeGreaterThan(70)
	await word(page, 'Das Haus').tap()
	await expect(card(page).locator('[data-slot="fundstellen"]')).toBeVisible()
	expect((await boxOf(text)).height).toBeGreaterThan(60)
	expect((await boxOf(stage(page))).height).toBeGreaterThanOrEqual(192)
	// One scroll of the page, past its header, shows both whole.
	await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
	await expect(stage(page)).toBeInViewport({ ratio: 1 })
	await expect(word(page, 'Das Haus')).toBeInViewport({ ratio: 1 })
})

test('a finger that shakes still taps, and one that moves drags the sheet', async ({ page }) => {
	await open(page, `${BANK}#blickpunkt-2`)
	const target = label(page, 'Beschriftung: Wasser')
	const viewBox = await drawing(page).getAttribute('viewBox')
	await swipe(page, await middleOf(target), { x: 40, y: 0 })
	await expect(drawing(page)).not.toHaveAttribute('viewBox', viewBox ?? '')
	await expect(target).toHaveAttribute('aria-pressed', 'false')
	await swipe(page, await middleOf(target), { x: 7, y: 0 })
	await expect(target).toHaveAttribute('aria-pressed', 'true')
})

test('a tap on a Verweis says where it leads', async ({ page }) => {
	await open(page, HAMMER)
	await button(page, /^Verweise \(/).tap()
	await expect(card(page)).toBeHidden()
	expect((await boxOf(verweise(page))).bottom).toBeCloseTo(844, 0)
	expect(await pageOverflow(page)).toEqual({ x: 0, y: 0 })

	await label(page, 'Verweis: Das Haus').tap()
	const targets = verweise(page).locator('[data-slot="verweis-ziele"]')
	await expect(targets).toContainText('„Das Haus“ steht auch auf:')
	await targets.getByRole('link').tap()
	await expect(page).toHaveURL(`${PLAN}#verweis-dashaus`)
})

test('on a wide touch screen, a tap on a Verweis marks its word in the Lesekarte too', async ({
	page,
}) => {
	await page.setViewportSize({ width: 1180, height: 820 })
	await open(page, `${HAMMER}#blickpunkt-1`)
	await button(page, /^Verweise \(/).tap()
	await button(page, 'Einpassen').tap()
	await label(page, 'Verweis: Das Haus').tap()
	await expect(word(page, 'Das Haus')).toHaveAttribute('data-pointed', 'true')
	await label(page, 'Verweis: Das Haus').tap()
	await expect(word(page, 'Das Haus')).not.toHaveAttribute('data-pointed')
})

for (const width of [320, 360, 390, 768]) {
	test(`every control can be reached and none lies on the picture, ${width}px`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 844 })
		await open(page, HAMMER)
		await button(page, 'Vergrößern').tap()
		await button(page, 'Legende').tap()
		const controls = [
			page.getByRole('navigation', { name: 'Zusammengehörige Schaubilder' }),
			button(page, 'Bilder'),
			...['Lesegang', 'Frei', 'Kartei', 'Original', 'Legende', 'Etikett', 'Einpassen'].map((name) =>
				button(page, name),
			),
			button(page, /^Verweise \(/),
			page.locator('[data-slot="blatt-plan"]'),
		]
		const area = await boxOf(stage(page))
		for (const control of controls) {
			await expect(control).toBeInViewport({ ratio: 1 })
			expect((await boxOf(control)).bottom, String(control)).toBeLessThanOrEqual(area.y)
		}
		expect((await pageOverflow(page)).x).toBe(0)

		await button(page, 'Etikett').tap()
		await button(page, 'Legende: Etikett').tap()
		await expect(button(page, 'Legende: Etikett')).toHaveAttribute('aria-expanded', 'false')
		await button(page, 'Original').tap()
		await expect(button(page, 'Original')).toHaveAttribute('aria-pressed', 'true')
		await button(page, 'Frei').tap()
		await expect(card(page)).toBeHidden()
		await button(page, 'Lesegang').tap()
		await expect(card(page)).toBeVisible()
	})
}

test('at 390px the controls take two lines', async ({ page }) => {
	await open(page, HAMMER)
	const lines = await Promise.all(
		[
			button(page, 'Lesegang'),
			button(page, 'Legende'),
			button(page, 'Vergrößern'),
			button(page, /^Verweise \(/),
			page.locator('[data-slot="blatt-plan"]'),
		].map(async (control) => Math.round((await middleOf(control)).y)),
	)
	expect(new Set(lines).size).toBe(2)
})

for (const width of [390, 800, 1440]) {
	test(`the keyboard takes the controls in the order they are shown, ${width}px`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 844 })
		await open(page, HAMMER)
		const controls = button(page, /^Verweise \(/)
			.locator('xpath=..')
			.getByRole('button')
		const middles = await controls.evaluateAll((items) =>
			items.map((item) => {
				const { x, y, width: across, height } = item.getBoundingClientRect()
				return { x: x + across / 2, y: Math.round(y + height / 2) }
			}),
		)
		expect(middles.length).toBeGreaterThan(6)
		expect(middles).toEqual(middles.toSorted((a, b) => a.y - b.y || a.x - b.x))
	})
}

test('the strip of pictures unfolds, scrolls, and leads to another Schaubild', async ({ page }) => {
	await open(page, HAMMER)
	await button(page, 'Bilder').tap()
	const tabs = page.getByRole('navigation', { name: 'Zusammengehörige Schaubilder' })
	await expect(tabs.getByRole('link').nth(1).locator('svg').first()).toBeVisible()
	expect((await boxOf(stage(page))).height).toBeGreaterThanOrEqual(192)
	expect((await pageOverflow(page)).x).toBe(0)
	await tabs.getByRole('link').first().tap()
	await expect(page).toHaveURL(new RegExp(`${PLAN}(\\?|$)`))
})

for (const colorScheme of ['light', 'dark'] as const) {
	test(`axe finds no violations, ${colorScheme}`, async ({ page }) => {
		await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
		await open(page, `${HAMMER}#blickpunkt-1`)
		expect(await runAxe(page, 'html'), 'a Blickpunkt').toEqual([])
		await word(page, 'Das Haus').tap()
		await button(page, 'Legende').tap()
		await button(page, 'Etikett').tap()
		expect(await runAxe(page, 'html'), 'a chosen word and a sign').toEqual([])
		await button(page, 'Text der Lesekarte').tap()
		await button(page, 'Bilder').tap()
		expect(await runAxe(page, 'html'), 'folded, with the strip').toEqual([])
		await button(page, /^Verweise \(/).tap()
		await label(page, 'Verweis: Das Haus').tap()
		expect(await runAxe(page, 'html'), 'a Verweis').toEqual([])
	})
}
