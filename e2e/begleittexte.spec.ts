import { expect, test } from 'playwright/test'

// The related texts of the Werke in the real content (issue #339), by address only.
const BIBLIOTHEK = '/wissensstadt/bibliothek'
const TEXTE = {
	vitafutur: ['sisyphos-erzaehlt', 'wege-zur-wissens-und-zivilgesellschaft'],
	xenia: [
		'marianne-der-unternehmer-und-gantenbein',
		'von-bedenkentraegern-und-innovatoren',
		'kunst-der-natur',
	],
	'information-2015': [
		'die-schwebende-infothek',
		'maerchen-und-mythen-zur-informationsgesellschaft',
	],
	'gestalt-balance': ['gestalt-analyse-kapitel-1'],
}

for (const [werk, slugs] of Object.entries(TEXTE)) {
	const werkUrl = `/atelier-fuer-innovationen/${werk}`

	test(`leads from the page of ${werk} to its related texts and back`, async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 })
		for (const slug of slugs) {
			await page.goto(werkUrl)
			await page.locator(`a[href="${BIBLIOTHEK}/${slug}"]`).click()
			await expect(page).toHaveURL(new RegExp(`/${slug}$`))
			await expect(page.locator(`[data-slot="rail-card"] a[href="${werkUrl}"]`)).toBeVisible()
			const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
			expect(overflow, slug).toBeLessThanOrEqual(0)
		}
		await page.goto(BIBLIOTHEK)
		for (const slug of slugs) {
			await expect(page.locator(`a[href="${BIBLIOTHEK}/${slug}"]`)).toHaveCount(1)
		}
	})
}
