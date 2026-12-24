import type { Page } from 'playwright/test'
import { expect, test } from 'playwright/test'

import { runAxe } from '../run-axe'

// The pages the Atelier brought (issue #329): the Landingpage, the Sitemap and everything
// below the Atelier. They come from the sitemap, so a new page is scanned without an entry here.
const ATELIER = '/atelier-fuer-innovationen'
const WERK = `${ATELIER}/haus-am-hang`

async function atelierPages(page: Page): Promise<string[]> {
	const xml = await (await page.request.get('/sitemap.xml')).text()
	return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
		.map(([, url]) => new URL(url).pathname)
		.filter((path) => path === '/' || path === '/sitemap' || path.startsWith(ATELIER))
}

test('knows the pages of the Atelier', async ({ page }) => {
	expect(await atelierPages(page)).toEqual(
		expect.arrayContaining([
			'/',
			'/sitemap',
			ATELIER,
			`${ATELIER}/werkgeschichte`,
			WERK,
			`${WERK}/das-dach`,
			`${WERK}/werkzeug`,
		]),
	)
})

for (const colorScheme of ['light', 'dark'] as const) {
	for (const width of [390, 1440]) {
		test(`axe finds no violations on any new page, ${colorScheme}, ${width}px`, async ({
			page,
		}) => {
			await page.emulateMedia({ colorScheme })
			await page.setViewportSize({ width, height: 900 })
			for (const path of await atelierPages(page)) {
				await page.goto(path)
				expect.soft(await runAxe(page, 'html'), path).toEqual([])
			}
		})
	}
}

// axe accepts a second H1 on a page.
test('has one H1 on every new page and skips no heading level', async ({ page }) => {
	for (const path of await atelierPages(page)) {
		await page.goto(path)
		const levels = await page
			.locator('h1:visible, h2:visible, h3:visible, h4:visible, h5:visible, h6:visible')
			.evaluateAll((headings) => headings.map(({ tagName }) => Number(tagName[1])))
		expect.soft(levels[0], path).toBe(1)
		expect
			.soft(
				levels.filter((level, index) =>
					index === 0 ? false : level === 1 || level > levels[index - 1] + 1,
				),
				path,
			)
			.toEqual([])
	}
})

test('names the tree and announces the current place in it', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto(`${WERK}/das-dach#die-rinne`)

	const tree = page.getByRole('navigation', { name: 'Inhalt von Das Haus am Hang' })
	await expect(tree.locator('[aria-current="page"]')).toContainText('Das Dach')
	await expect(tree.locator('[aria-current="location"]')).toHaveText('Die Rinne')
})

test('names every Matrix as a region, also one that fits', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto(`${WERK}/werkzeug`)

	const small = page.getByRole('region', { name: 'Tabelle 1 Kleine Tabelle' })
	await expect(small).toBeVisible()
	await expect(small).not.toHaveAttribute('tabindex')
	await expect(page.getByRole('region', { name: 'Tabelle 2 Breite Tabelle' })).toHaveAttribute(
		'tabindex',
		'0',
	)
	await expect(page.getByRole('region', { name: /^Tabelle ohne Titel \d$/ })).toHaveCount(2)
})

test('describes every picture of a Teil', async ({ page }) => {
	await page.goto(`${WERK}/werkzeug`)

	const pictures = page.locator('[data-slot="rich-text"] img')
	await expect(pictures).toHaveCount(4)
	for (const picture of await pictures.all()) {
		await expect(picture).toHaveAttribute('alt', /\S/)
	}
})
