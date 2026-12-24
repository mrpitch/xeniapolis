import type { Page } from 'playwright/test'
import { expect, test } from 'playwright/test'

// Reading the Atelier without JavaScript (issue #329): text, table of contents, footnotes
// and pictures. No control stands there that a script would have to answer.
const ATELIER = '/atelier-fuer-innovationen'
const WERK = `${ATELIER}/haus-am-hang`
const WERKZEUG = `${WERK}/werkzeug`

test.use({ javaScriptEnabled: false })

function main(page: Page) {
	return page.getByRole('main')
}

for (const width of [390, 1440]) {
	test.describe(`${width}px`, () => {
		test.use({ viewport: { width, height: 900 } })

		test('leads from the Einstieg to the text of a Teil', async ({ page }) => {
			await page.goto(ATELIER)
			await main(page).getByRole('link', { name: 'Das Haus am Hang' }).first().click()
			await expect(page).toHaveURL(WERK)
			await main(page).getByRole('link', { name: 'Das Dach', exact: true }).click()
			await expect(page).toHaveURL(`${WERK}/das-dach`)
			await expect(page.getByText('Auf dem First sitzt ein erfundener Vogel.')).toBeVisible()
		})

		test('shows every chapter and subchapter on the page of the Werk', async ({ page }) => {
			await page.goto(WERK)
			await expect(main(page).getByRole('button')).toHaveCount(0)

			await main(page).getByRole('link', { name: 'Die roten Ziegel' }).click()
			await expect(page).toHaveURL(`${WERK}/das-dach#die-roten-ziegel`)
			await expect(page.getByRole('heading', { name: 'Die roten Ziegel' })).toBeInViewport()
		})

		test('shows the outline of an earlier Fassung', async ({ page }) => {
			await page.goto(`${ATELIER}/werkgeschichte`)
			await expect(main(page).getByRole('button')).toHaveCount(0)
			await expect(page.locator('[data-slot="vorstufen-steckbrief"] li').first()).toBeVisible()
		})

		test('shows the pictures of a Teil, and no button that does nothing', async ({ page }) => {
			await page.goto(WERKZEUG)
			await expect(main(page).getByRole('button')).toHaveCount(0)
			await expect(main(page).getByRole('combobox')).toHaveCount(0)

			const pictures = page.locator('[data-slot="rich-text"] img')
			await expect(pictures).toHaveCount(4)
			for (const picture of await pictures.all()) {
				await picture.scrollIntoViewIfNeeded()
				await expect
					.poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
					.toBeGreaterThan(0)
			}
		})

		test('leads to a footnote and back', async ({ page }) => {
			await page.goto(WERKZEUG)
			await page.getByRole('link', { name: 'Fußnote 1', exact: true }).click()
			await expect(page.locator('#fussnote_1')).toBeInViewport()
			await page.getByRole('link', { name: 'Zurück zum Text, Fußnote 1' }).click()
			await expect(page.locator('#fussnote_1_ziffer')).toBeInViewport()
		})

		test("unfolds the author's overview", async ({ page }) => {
			await page.goto(WERKZEUG)
			await page.getByText('Übersicht des Autors').click()
			await expect(page.getByText('Vom Schlagen – Vom Treffen')).toBeVisible()
		})

		test('lets the keyboard scroll a wide Matrix', async ({ page }) => {
			await page.goto(WERKZEUG)
			const matrix = page.getByRole('region', { name: 'Tabelle 2 Breite Tabelle' })
			await matrix.focus()
			await expect(matrix).toBeFocused()
			await page.keyboard.press('ArrowRight')
			await expect.poll(() => matrix.evaluate(({ scrollLeft }) => scrollLeft)).toBeGreaterThan(0)
		})
	})
}

test('prints nothing over the Wortmarke on a phone', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await page.goto(WERK)
	const header = page.locator('[data-slot="mobile-header"]')
	await expect(header.getByText('Die Suche benötigt JavaScript.')).toBeHidden()
})

test('leads from the sticky bar to the contents below 1024px', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await page.goto(`${WERK}/das-dach`)
	const bar = page.getByRole('navigation', { name: 'Im Text blättern' })
	await bar.getByRole('link', { name: 'Inhalt' }).click()
	await expect(page).toHaveURL(WERK)
	await expect(page.getByRole('heading', { name: 'Inhalt' })).toBeVisible()
})

test('shows the tree in the column from 1024px on', async ({ page }) => {
	await page.setViewportSize({ width: 1024, height: 900 })
	await page.goto(`${WERK}/das-dach`)
	const tree = page.getByRole('navigation', { name: 'Inhalt von Das Haus am Hang' })
	await tree.getByRole('link', { name: 'Die Ziegel' }).click()
	await expect(page).toHaveURL(`${WERK}/das-dach#die-ziegel`)
	await expect(page.getByRole('heading', { name: 'Die Ziegel', exact: true })).toBeInViewport()
	await tree.getByRole('link', { name: 'Das Werkzeug' }).click()
	await expect(page).toHaveURL(WERKZEUG)
})
