import { expect, test } from 'playwright/test'

import { STORAGE_KEY, VERSION } from '../src/lib/reading-state/store'

// The header of the real content. It has no published Werk yet, so nothing in it names the
// Atelier. The first Werk (issue #335) brings the Strang in and changes this spec.
for (const address of ['/', '/wissensstadt', '/impressum', '/gibt-es-nicht']) {
	test(`names no Atelier at ${address}`, async ({ page }) => {
		await page.goto(address)
		const header = page.locator('[data-slot="header"]')

		await header.getByRole('button', { name: 'Strang wechseln' }).click()
		await expect(page.getByRole('menuitem')).toHaveText([
			'Städte des Wissens',
			'Xeniapolis-Übersicht',
		])
		await expect(header).not.toContainText('Atelier')
		await expect(page.locator('[data-slot="mobile-header"]')).not.toContainText('Atelier')
	})
}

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
