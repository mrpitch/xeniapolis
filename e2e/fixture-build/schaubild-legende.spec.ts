import { expect, type Page, test } from 'playwright/test'

import { runAxe } from '../run-axe'

// The legend on the stage of a Schaubild (issue #362).
const SCHAUBILDER = '/atelier-fuer-innovationen/haus-am-hang/schaubilder'
const PLAN = `${SCHAUBILDER}/abbildung-1-der-gro-e-plan`
const HAMMER = `${SCHAUBILDER}/der-hammer-im-plan`

// The node of every shape on the plan that is a loud box with a term.
const BEGRIFFE = ['haus', 'keller', 'rueckweg']

const legend = (page: Page) => page.locator('[data-slot="legende"]')
const toggle = (page: Page) => legend(page).getByRole('button', { name: /^Legende/ })
const signs = (page: Page) =>
	legend(page).getByRole('group', { name: 'Zeichen hervorheben' }).getByRole('button')
// On a wide stage, what it means follows its name.
const sign = (page: Page, name: string) =>
	legend(page).getByRole('button', { name: new RegExp(`^${name}(?: |$)`) })

async function open(page: Page, path = PLAN) {
	await page.goto(path)
	await expect(page.locator('[data-slot="buehne"]')).toHaveAttribute('tabindex', '0')
}

async function unfold(page: Page) {
	await toggle(page).click()
	await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true')
}

// The nodes on the stage at their full strength.
function clearNodes(page: Page) {
	return page
		.locator('[data-slot="buehne"] [role="img"] [data-node]')
		.evaluateAll((nodes) =>
			nodes
				.filter((node) => getComputedStyle(node).opacity === '1')
				.map((node) => node.getAttribute('data-node')),
		)
}

test('lists only the kinds that occur, each with its sign and name', async ({ page }) => {
	await open(page)
	await expect(signs(page)).toHaveCount(0)
	await unfold(page)
	await expect(signs(page)).toHaveText([
		'Linieverbindet oder umrandet etwas',
		'Feldeine große, helle Fläche',
		'Begriffein hervorgehobenes Wort',
		'Etiketteine kleine Beschriftung',
		'Blaue Formeine Form, die im Original blau ist',
		'Miniaturein kleines Bild im Bild',
		'Bildein Foto oder eine Grafik',
	])
	await expect(signs(page).locator('svg')).toHaveCount(7)

	await open(page, HAMMER)
	await unfold(page)
	await expect(signs(page)).toHaveText([/^Etikett/, /^Blaue Form/])
})

test('a picked sign brings its kind forward, and picked again releases it', async ({ page }) => {
	await open(page)
	const all = await clearNodes(page)
	await unfold(page)

	await sign(page, 'Begriff').click()
	await expect(sign(page, 'Begriff')).toHaveAttribute('aria-pressed', 'true')
	expect(await clearNodes(page)).toEqual(BEGRIFFE)

	// One sign at a time.
	await sign(page, 'Bild').click()
	await expect(sign(page, 'Begriff')).toHaveAttribute('aria-pressed', 'false')
	expect(await clearNodes(page)).toEqual(['stift'])

	await sign(page, 'Bild').click()
	await expect(sign(page, 'Bild')).toHaveAttribute('aria-pressed', 'false')
	expect(await clearNodes(page)).toEqual(all)
})

test('a miniature comes forward with what lies on it', async ({ page }) => {
	await open(page)
	await unfold(page)
	await sign(page, 'Miniatur').click()
	await expect(sign(page, 'Miniatur')).toHaveAttribute('aria-pressed', 'true')
	expect(await clearNodes(page)).toEqual(['hammer-folie', 'hammer-klein', 'entwurf-folie'])
})

test('works by the keyboard alone, and its arrow keys leave the sheet where it is', async ({
	page,
}) => {
	await open(page)
	await page.getByRole('button', { name: 'Vergrößern', exact: true }).click()
	const drawing = page.locator('[data-slot="buehne"] [data-slot="zeichnung"][role="img"]')
	await expect(drawing).not.toHaveAttribute('viewBox', /^0 0 /)
	const viewBox = await drawing.getAttribute('viewBox')

	await toggle(page).focus()
	await page.keyboard.press('Enter')
	await page.keyboard.press('Tab')
	await expect(sign(page, 'Linie')).toBeFocused()
	await page.keyboard.press('ArrowDown')
	await page.keyboard.press('ArrowDown')
	await expect(sign(page, 'Begriff')).toBeFocused()
	await page.keyboard.press('Space')
	await expect(sign(page, 'Begriff')).toHaveAttribute('aria-pressed', 'true')
	expect(await clearNodes(page)).toEqual(BEGRIFFE)
	await page.keyboard.press('Space')
	await expect(sign(page, 'Begriff')).toHaveAttribute('aria-pressed', 'false')
	await expect(drawing).toHaveAttribute('viewBox', viewBox ?? '')
})

test('folds away and still names the picked sign', async ({ page }) => {
	await open(page)
	await unfold(page)
	await sign(page, 'Begriff').click()
	await toggle(page).click()
	await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false')
	await expect(toggle(page)).toHaveText('Legende: Begriff')
	await expect(signs(page)).toHaveCount(0)
	expect(await clearNodes(page)).toEqual(BEGRIFFE)
})

test('the original drawing has no legend and shows every shape', async ({ page }) => {
	await open(page)
	const all = await clearNodes(page)
	await unfold(page)
	await sign(page, 'Begriff').click()
	await page.getByRole('button', { name: 'Original', exact: true }).click()
	await expect(legend(page)).toBeHidden()
	expect(await clearNodes(page)).toEqual(all)

	await page.getByRole('button', { name: 'Kartei', exact: true }).click()
	await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true')
	await expect(toggle(page)).toHaveText('Legende: Begriff')
	expect(await clearNodes(page)).toEqual(BEGRIFFE)
})

test('a tag that lies under the legend stands above it with the focus', async ({ page }) => {
	await page.setViewportSize({ width: 1024, height: 600 })
	await open(page)
	await unfold(page)
	const zoomIn = page.getByRole('button', { name: 'Vergrößern', exact: true })
	await page.locator('[data-slot="buehne"]').focus()
	for (let step = 0; step < 12; step++) await page.keyboard.press('+')
	await expect(zoomIn).toBeDisabled()
	// In the lower right corner of the sheet, its miniature reaches to the top of the stage.
	for (let step = 0; step < 40; step++) {
		await page.keyboard.press('ArrowRight')
		await page.keyboard.press('ArrowDown')
	}
	const tag = page.locator('[data-slot="miniatur-marken"] a')
	// The one miniature of the fixture never gets as far left as the legend on a wide stage.
	await page.addStyleTag({ content: '[data-slot="legende"] { left: 18rem }' })
	const isOnTop = () =>
		tag.evaluate((element) => {
			const { x, y, width, height } = element.getBoundingClientRect()
			return element.contains(document.elementFromPoint(x + width / 2, y + height / 2))
		})
	await expect.poll(isOnTop).toBe(false)
	await page.keyboard.press('Tab')
	await expect(tag).toBeFocused()
	expect(await isOnTop()).toBe(true)
})

// In a narrow window it is not on the stage (schaubild-schmal.spec.ts).
for (const [width, height] of [
	[1024, 768],
	[1440, 900],
]) {
	test(`leaves the middle of the fitted sheet free at ${width} × ${height}`, async ({ page }) => {
		await page.setViewportSize({ width, height })
		await open(page)
		await unfold(page)
		// The longest name in the head, too.
		await sign(page, 'Blaue Form').click()
		const { card, stage, middle, isLastReachable } = await page.evaluate(() => {
			function boxOf(selector: string) {
				const box = document.querySelector(selector)?.getBoundingClientRect()
				if (!box) throw new Error(`no ${selector}`)
				return box
			}
			const sheet = boxOf('[data-slot="buehne"] [data-slot="zeichnung"] svg > rect')
			const list = document.querySelector('[data-slot="legende"] [data-slot="toggle-group"]')
			list?.scrollTo(0, list.scrollHeight)
			const last = list?.lastElementChild?.getBoundingClientRect()
			const frame = boxOf('[data-slot="legende"] > div')
			return {
				card: frame.toJSON() as DOMRect,
				stage: boxOf('[data-slot="buehne"]').toJSON() as DOMRect,
				middle: sheet.x + sheet.width / 2,
				isLastReachable: last !== undefined && last.bottom <= frame.bottom + 0.5,
			}
		})
		expect(card.right).toBeLessThan(middle)
		expect(card.left).toBeGreaterThanOrEqual(stage.left)
		expect(card.bottom).toBeLessThanOrEqual(stage.bottom)
		expect(isLastReachable).toBe(true)
	})
}

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false })

	test('there is no legend that does nothing', async ({ page }) => {
		await page.goto(PLAN)
		await expect(legend(page)).toBeHidden()
	})
})

for (const colorScheme of ['light', 'dark'] as const) {
	for (const width of [390, 1440]) {
		test(`axe finds no violations, folded, unfolded and with a pick, ${colorScheme}, ${width}px`, async ({
			page,
		}) => {
			await page.emulateMedia({ colorScheme })
			await page.setViewportSize({ width, height: 900 })
			await open(page)
			expect(await runAxe(page, 'html'), 'folded').toEqual([])
			await unfold(page)
			expect(await runAxe(page, 'html'), 'unfolded').toEqual([])
			await sign(page, 'Begriff').click()
			await expect(sign(page, 'Begriff')).toHaveAttribute('aria-pressed', 'true')
			expect(await runAxe(page, 'html'), 'with a pick').toEqual([])
		})
	}
}
