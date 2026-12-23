import type { Page } from 'playwright/test'
import { expect, test } from 'playwright/test'

import { STORAGE_KEY, VERSION } from '../src/lib/reading-state/store'

// Playwright check for the first-paint script (issue #195), against the static export served by
// `pnpm serve:out` (playwright.config.ts starts it as the webServer). Run with `pnpm build` done
// first: `pnpm build && pnpm test:e2e`.

async function seedStoredVisit(
	page: Page,
	id = 'wissensstadt/leitthema/einstimmung-zur-zukunftsgestaltung',
): Promise<void> {
	await page.addInitScript(
		(seed: { key: string; version: number; id: string }) => {
			localStorage.setItem(
				seed.key,
				JSON.stringify({ version: seed.version, visits: { [seed.id]: Date.now() } }),
			)
		},
		{ key: STORAGE_KEY, version: VERSION, id },
	)
}

test('sets data-returning before paint when a stored visit exists', async ({ page }) => {
	await seedStoredVisit(page)

	await page.goto('/', { waitUntil: 'domcontentloaded' })

	await expect(page.locator('html')).toHaveAttribute('data-returning', '')
})

test('leaves Erstbesuch before paint for a Viertel-only visitor', async ({ page }) => {
	await seedStoredVisit(page, 'wissensstadt/stadt/annaeherung')

	await page.goto('/', { waitUntil: 'domcontentloaded' })

	await expect(page.locator('html')).not.toHaveAttribute('data-returning')
})

test('leaves Erstbesuch when there is no stored visit', async ({ page }) => {
	await page.goto('/', { waitUntil: 'domcontentloaded' })

	await expect(page.locator('html')).not.toHaveAttribute('data-returning')
})

test('no layout shift between Erstbesuch and a Viertel-only visit', async ({ page }) => {
	await page.goto('/')
	const erstbesuchHeight = await page.evaluate(() => document.body.getBoundingClientRect().height)

	await seedStoredVisit(page, 'wissensstadt/stadt/annaeherung')
	await page.goto('/')
	const wiederkehrHeight = await page.evaluate(() => document.body.getBoundingClientRect().height)

	expect(wiederkehrHeight).toBe(erstbesuchHeight)
})

test('leaves Erstbesuch when storage access throws (e.g. blocked)', async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(window, 'localStorage', {
			get() {
				throw new Error('storage is blocked')
			},
		})
	})

	await page.goto('/')

	await expect(page.locator('html')).not.toHaveAttribute('data-returning')
})

test('leaves Erstbesuch when scripts are disabled', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false })
	const page = await context.newPage()

	await page.goto('/')

	await expect(page.locator('html')).not.toHaveAttribute('data-returning')
	await context.close()
})
