import { expect, test } from 'playwright/test'

import { runAxe } from '../run-axe'

// The Leseseite of a Teil. It runs on the fixture
// Werke, whose invented text stays the same.
const WERK = '/atelier-fuer-innovationen/haus-am-hang'

test('shows a Teil with its number, its text, its gap and its image', async ({ page }) => {
	await page.goto(`${WERK}/das-fundament`)

	const main = page.getByRole('main')
	await expect(main.getByRole('heading', { level: 1 })).toHaveText('Das Fundament')
	await expect(main.getByText('Das Haus am Hang · Teil I', { exact: true })).toBeVisible()
	await expect(main.getByText('sieben erfundene Steine')).toBeVisible()
	await expect(main.getByText('[Lücke im Manuskript]')).toBeVisible()
	await expect(main.getByRole('img', { name: 'Testbild der Steine' })).toHaveAttribute(
		'src',
		`/content${WERK}/das-fundament/steine.svg`,
	)
})

test('links the Werkgeschichte from a Werk with earlier versions only', async ({ page }) => {
	const link = page.getByRole('main').getByRole('link', { name: 'Zur Werkgeschichte' })

	await page.goto('/atelier-fuer-innovationen/kleines-heft/das-heft')
	await expect(link).toHaveCount(0)

	await page.goto(`${WERK}/das-fundament`)
	await link.click()
	await expect(page).toHaveURL('/atelier-fuer-innovationen/werkgeschichte#haus-am-hang')
})

test('reaches every H2 and H3 by its own anchor', async ({ page }) => {
	await page.goto(`${WERK}/das-fundament`)

	const headings = page.locator('[data-slot="rich-text"]').locator('h2, h3')
	await expect(headings).toHaveText(['Der Plan', 'Der erste Stein', '1.2', 'Der Plan'])
	expect(await headings.evaluateAll((elements) => elements.map(({ id }) => id))).toEqual([
		'der-plan',
		'der-erste-stein',
		'1-2',
		'der-plan-2',
	])

	await page.goto(`${WERK}/das-fundament#der-plan-2`)
	await expect(page.locator(':target')).toHaveText('Der Plan')
})

test('gives a Teil that is not worked in no previous or next link', async ({ page }) => {
	const neighbours = page.locator('[data-slot="ortsleiste"]').getByRole('link', { name: /[←→]/ })

	await page.goto(`${WERK}/werkzeug`)
	await expect(neighbours).toHaveCount(1)

	await page.goto(`${WERK}/notizen`)
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lose Notizen')
	await expect(neighbours).toHaveCount(0)
})

test('shows the date, the length and the reading time under the title', async ({ page }) => {
	const stand = page.locator('[data-slot="stand-vermerk"]')

	await page.goto(`${WERK}/das-dach`)
	await expect(stand).toContainText(/^Stand:\sFrühjahr 1999 · [\d.]+\sWörter · \d+\sMin\./)

	await page.goto(`${WERK}/notizen`)
	await expect(stand).toContainText(/^Stand:\s3\. Januar 1991, unvollendet · /)
})

test('says that a Teil is not worked in, and leads to its Werk', async ({ page }) => {
	await page.goto(`${WERK}/das-fundament`)
	const head = page.locator('[data-slot="inhaltsseite-head"]')
	await expect(head.locator('[data-slot="vermerk"]')).toHaveCount(0)

	await page.goto(`${WERK}/notizen`)
	await expect(page.locator('[data-slot="weiterlesen"]')).toHaveCount(0)
	await expect(head.locator('[data-slot="vermerk"]')).toContainText('Nicht eingearbeitet')
	await head.getByRole('link', { name: 'Zum Werk' }).click()
	await expect(page).toHaveURL(WERK)
})

test('names a chapter with only a number in the lists, not in the text', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto(`${WERK}/das-fundament#1-2`)

	await expect(page.locator(':target')).toHaveText('1.2')
	await expect(
		page
			.getByRole('navigation', { name: 'Inhalt von Das Haus am Hang' })
			.getByRole('link', { name: '1.2 Ohne Titel' }),
	).toBeVisible()

	await page.goto(WERK)
	await expect(page.getByRole('link', { name: '1.2 Ohne Titel', includeHidden: true })).toHaveCount(
		1,
	)
})

test('comes back to the end of the text from the next Teil', async ({ page }) => {
	await page.goto(`${WERK}/das-dach#der-first`)
	const link = page.getByRole('navigation', { name: 'Weiterlesen' }).getByRole('link').first()
	await link.scrollIntoViewIfNeeded()
	const place = await page.evaluate(() => window.scrollY)
	expect(place).toBeGreaterThan(500)

	await link.click()
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Das Fundament')
	await page.goBack()

	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Das Dach')
	await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(place)
})

for (const width of [390, 1440]) {
	test(`sets the two Teile at the end ${width === 390 ? 'below' : 'beside'} each other, ${width}px`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 })
		await page.goto(`${WERK}/das-fundament`)
		const cards = page.locator('[data-slot="weiterlesen"] li')
		await expect(cards).toHaveText(['PrologVor dem Bau', 'Teil IIDas Dach'])

		const [first, second] = await cards.evaluateAll((items) =>
			items.map((item) => item.getBoundingClientRect().top),
		)
		expect(first === second).toBe(width === 1440)
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
	})
}

for (const colorScheme of ['light', 'dark'] as const) {
	test(`axe finds no violations in the frame, ${colorScheme} mode`, async ({ page }) => {
		await page.emulateMedia({ colorScheme })
		for (const [teil, slots] of [
			['notizen', ['inhaltsseite-head']],
			['das-fundament', ['inhaltsseite-head', 'weiterlesen']],
		] as const) {
			await page.goto(`${WERK}/${teil}`)
			await expect(page.locator('html')).toHaveClass(new RegExp(colorScheme))
			for (const slot of slots) {
				expect(await runAxe(page, `[data-slot="${slot}"]`)).toEqual([])
			}
		}
	})
}

test('moves nothing in the frame with reduced motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.goto(`${WERK}/das-fundament`)

	const links = page.locator('[data-slot="stand-vermerk"] a, [data-slot="weiterlesen"] a')
	await expect(links).toHaveCount(3)
	expect(
		await links.evaluateAll((items) =>
			items.map((item) => getComputedStyle(item).transitionDuration),
		),
	).toEqual(['0s', '0s', '0s'])
})

test('sets title and headings in the sizes of the Leseseite', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto(`${WERK}/werkzeug`)

	function sizeOf(selector: string) {
		return page
			.locator(selector)
			.first()
			.evaluate((element) => {
				const { fontSize, fontWeight, marginTop } = getComputedStyle(element)
				return { fontSize, fontWeight, marginTop }
			})
	}
	expect((await sizeOf('h1')).fontSize).toBe('48px')
	expect(await sizeOf('[data-slot="rich-text"] > h4')).toEqual({
		fontSize: '16px',
		fontWeight: '500',
		marginTop: '8px',
	})
	await page.setViewportSize({ width: 390, height: 900 })
	expect((await sizeOf('h1')).fontSize).toBe('36px')
})

test('sets an H2 that opens the text 40px below the head or the Übersicht', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })

	function spaceAboveFirstH2(above: string) {
		return page.evaluate((selector) => {
			const upper = document.querySelector(selector)
			const heading = document.querySelector('[data-slot="rich-text"] > h2')
			if (!upper || !heading) throw new Error(`no H2 or no ${selector}`)
			return Math.round(heading.getBoundingClientRect().top - upper.getBoundingClientRect().bottom)
		}, above)
	}

	await page.goto('/atelier-fuer-innovationen/kleines-heft/das-heft')
	expect(await spaceAboveFirstH2('[data-slot="inhaltsseite-head"]')).toBe(40)

	await page.goto('/atelier-fuer-innovationen/die-bank/der-text')
	expect(await spaceAboveFirstH2('[data-slot="uebersicht"]')).toBe(40)

	await page.goto(`${WERK}/das-fundament`)
	expect(await spaceAboveFirstH2('[data-slot="rich-text"] > :has(+ h2)')).toBe(48)
})
