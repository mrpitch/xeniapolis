import { expect, test } from 'playwright/test'

// The page of a Werk. It runs on the fixture Werke,
// whose invented text stays the same.
const ATELIER = '/atelier-fuer-innovationen'
const HAUS = `${ATELIER}/haus-am-hang`

test('names the Einstieg in the breadcrumb', async ({ page }) => {
	await page.goto(HAUS)

	await expect(
		page.locator('[data-slot="ortsleiste"]').getByRole('link', { name: 'Atelier' }),
	).toHaveAttribute('href', ATELIER)
})

test('starts reading at the Prolog', async ({ page }) => {
	await page.goto(HAUS)
	await page.getByRole('link', { name: 'Mit dem Prolog beginnen' }).click()

	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vor dem Bau')
})

test('shows and hides the subchapters of one Teil, and follows one to its place', async ({
	page,
}) => {
	await page.goto(HAUS)
	const fundament = page.locator('[data-slot="teil-zeile"]').filter({ hasText: 'Das Fundament' })
	const stein = fundament.getByRole('link', { name: 'Der erste Stein' })

	await expect(stein).toBeHidden()
	await fundament.getByRole('button', { name: 'Unterpunkte zeigen' }).click()
	await expect(stein).toBeVisible()
	await fundament.getByRole('button', { name: 'Unterpunkte ausblenden' }).click()
	await expect(stein).toBeHidden()

	await fundament.getByRole('button', { name: 'Unterpunkte zeigen' }).click()
	await stein.click()
	await expect(page).toHaveURL(/das-fundament#der-erste-stein$/)
	await expect(page.getByRole('heading', { name: 'Der erste Stein' })).toBeInViewport()
})

test('links every entry to an anchor its Teil has', async ({ page }) => {
	for (const werk of [HAUS, `${ATELIER}/der-zaun`]) {
		await page.goto(werk)
		const hrefs = await page
			.locator('[data-slot="gliederungspunkt"]')
			.evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
		expect(hrefs.length).toBeGreaterThan(0)

		for (const href of hrefs) {
			await page.goto(href)
			await expect(page.locator(':target')).toHaveCount(1)
		}
	}
})

test('marks the gap and the Teil that is not worked in', async ({ page }) => {
	await page.goto(HAUS)
	const zeilen = page.locator('[data-slot="teil-zeile"]')

	await expect(
		zeilen.filter({ hasText: 'Das Fundament' }).getByRole('link', { name: 'Der Plan Lücke' }),
	).toBeVisible()
	await expect(zeilen.filter({ hasText: 'Lose Notizen' })).toContainText('Nicht eingearbeitet')
})

test('names a gap before the first chapter of a complete Teil', async ({ page }) => {
	await page.goto(`${ATELIER}/der-zaun`)

	await expect(page.locator('[data-slot="teil-vermerk"]')).toHaveText('Lücke')
})

test('lists the chapters of a Werk with one Teil directly', async ({ page }) => {
	await page.goto(`${ATELIER}/der-zaun`)

	await expect(page.getByRole('link', { name: 'Die erste Latte' })).toBeVisible()
	await page.getByRole('link', { name: 'Lesen', exact: true }).click()
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Der Zaun im Garten')
})

test('lists the related texts at the end of the page, two in a row from 768', async ({ page }) => {
	await page.goto(HAUS)
	const section = page.locator('[data-slot="begleittexte"]')
	const cards = section.getByRole('link')
	await expect(cards).toHaveCount(2)
	await expect(cards.nth(1)).toContainText(/Rede vom 4\. Mai 1990 · 8\sWörter · /)

	async function tops() {
		return cards.evaluateAll((links) => links.map((link) => link.getBoundingClientRect().top))
	}
	for (const { width, inOneRow } of [
		{ width: 390, inOneRow: false },
		{ width: 768, inOneRow: true },
		{ width: 1440, inOneRow: true },
	]) {
		await page.setViewportSize({ width, height: 900 })
		const [first, second] = await tops()
		expect(first === second).toBe(inOneRow)
		expect(
			await page.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
			),
		).toBe(0)
	}

	await cards.nth(1).click()
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Rede vor dem Haus')
})

test('has no section for related texts without one', async ({ page }) => {
	await page.goto(`${ATELIER}/kleines-heft`)

	await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
	await expect(page.getByText('Begleittexte')).toHaveCount(0)
})

test('moves nothing when the reader asked for less motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.goto(HAUS)

	// Without the Ortsleiste, whose links fade their colour on every page.
	const controls = page
		.locator('[data-slot="werk-detail"] > :not([data-slot="ortsleiste"])')
		.locator('button, a')
	const moving = await controls.evaluateAll((elements) =>
		elements
			.flatMap((element) => [element, ...element.querySelectorAll('svg')])
			.map((element) => getComputedStyle(element))
			.filter(
				({ transitionProperty, transitionDuration, animationName }) =>
					animationName !== 'none' ||
					(transitionProperty !== 'none' && transitionDuration !== '0s'),
			)
			.map(({ transitionProperty }) => transitionProperty),
	)
	expect(moving).toEqual([])
})

test('follows the dark Darstellung', async ({ page }) => {
	await page.goto(HAUS)
	const title = page.getByRole('heading', { level: 1 })
	const light = await title.evaluate((element) => getComputedStyle(element).color)

	await page.emulateMedia({ colorScheme: 'dark' })
	await page.reload()
	await expect(page.locator('html')).toHaveClass(/dark/)
	expect(await title.evaluate((element) => getComputedStyle(element).color)).not.toBe(light)
})

// 1024: Figma 37140:24990. 1440: the content starts where the Header's text does
// (docs/reference/design/kartei-design-system.md, Content width).
for (const { width, left } of [
	{ width: 1024, left: 48 },
	{ width: 1440, left: 104 },
]) {
	test(`draws the content 896px wide, ${left}px from the left at ${width}`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 })
		await page.goto(HAUS)

		for (const slot of ['werk-kopf', 'werk-inhalt']) {
			const box = await page.locator(`[data-slot="${slot}"]`).first().boundingBox()
			expect(box?.x).toBe(left)
		}
		const inhalt = await page.locator('[data-slot="werk-inhalt"]').first().boundingBox()
		expect(inhalt?.width).toBe(896)
	})
}
