import { expect, test } from 'playwright/test'

import { STORAGE_KEY, VERSION } from '../src/lib/reading-state/store'

// The header of the real content.
for (const address of ['/', '/wissensstadt', '/impressum', '/gibt-es-nicht']) {
	test(`offers both Stränge at ${address}`, async ({ page }) => {
		await page.goto(address)

		await page
			.locator('[data-slot="header"]')
			.getByRole('button', { name: 'Strang wechseln' })
			.click()
		await expect(page.getByRole('menuitem')).toHaveText([
			'Städte des Wissens',
			'Atelier für Innovationen',
			'Xeniapolis-Übersicht',
		])
	})
}

test('names Xenia in the Menu of the Atelier', async ({ page }) => {
	await page.goto('/atelier-fuer-innovationen')

	await page
		.locator('[data-slot="header"]')
		.getByRole('link', { name: 'Xenia', exact: true })
		.click()
	await expect(page).toHaveURL('/atelier-fuer-innovationen/xenia')
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Xenia')
})

test('keeps every area of the Wissensstadt and "Ihre Wege" on one row at 1024px', async ({
	page,
}) => {
	const visits = { 'wissensstadt/rundgaenge/besuch-im-zentrum/am-zentrum': Date.now() }
	await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
		STORAGE_KEY,
		JSON.stringify({ version: VERSION, visits }),
	] as const)
	await page.setViewportSize({ width: 1024, height: 700 })
	await page.goto('/wissensstadt/stadt')
	await expect(page.getByRole('button', { name: /Ihre Wege/ })).toBeVisible()
	const boxes = await page
		.locator('[data-slot="header"]')
		.locator('a, button')
		.evaluateAll((elements) =>
			elements.map((element) => {
				const { left, right } = element.getBoundingClientRect()
				return { left, right }
			}),
		)
	boxes.slice(1).forEach(({ left }, index) => {
		expect(left).toBeGreaterThanOrEqual(boxes[index].right)
	})
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
	)
	expect(overflow).toBe(0)
})
