import type { Locator, Page } from 'playwright/test'
import { expect, test } from 'playwright/test'

import { STORAGE_KEY, VERSION } from '../src/lib/reading-state/store'

// Playwright check for the Startseite's Wiederkehr (issue #218, after #202):
// the hero resumes the newest Lesezeichen, "Weitere Wege" and the header's
// "Ihre Wege" list the others. Against the static export served by
// `pnpm serve:out` (playwright.config.ts starts it as the webServer). Run
// with `pnpm build` done first: `pnpm build && pnpm test:e2e`. The real
// content graph's own IDs, not a fixture: a static export has only the one
// content tree, the same the first-paint spec's own `wissensstadt/stadt/annaeherung` id
// already relies on.

async function seedVisits(page: Page, visits: Readonly<Record<string, number>>): Promise<void> {
	await page.addInitScript(
		(seed: { key: string; version: number; visits: Readonly<Record<string, number>> }) => {
			localStorage.setItem(seed.key, JSON.stringify({ version: seed.version, visits: seed.visits }))
		},
		{ key: STORAGE_KEY, version: VERSION, visits },
	)
}

// Of the Startseite's "Rundgang starten" links, only the hero's gives way to
// "Weiterlesen" or "Fortsetzen" on Wiederkehr. Every Rundgang-Karte further
// down keeps its own in both states, so a page-wide query matches those too.
function startHero(page: Page): Locator {
	return page.locator('[data-slot="hero-section-7"]')
}

const DAY = 24 * 60 * 60 * 1000

test('resumes the newest Lesezeichen in the hero and lists the others under "Weitere Wege"', async ({
	page,
}) => {
	const now = Date.now()
	await seedVisits(page, {
		'wissensstadt/rundgaenge/besuch-im-zentrum/am-zentrum': now - 3 * DAY,
		'wissensstadt/leitthema/einstimmung-zur-zukunftsgestaltung': now - 1 * DAY,
	})

	await page.goto('/wissensstadt')

	// The Themen-Weg was opened last, so the hero resumes it.
	await expect(startHero(page).getByRole('link', { name: 'Weiterlesen' })).toBeVisible()
	await expect(startHero(page).getByRole('link', { name: 'Rundgang starten' })).not.toBeVisible()
	await expect(page.getByText('Willkommen zurück')).not.toBeVisible()
	await expect(
		page.getByRole('heading', {
			name: 'Städte des Wissens als Stätten der Begegnung.',
			exact: true,
		}),
	).toBeVisible()

	await page.getByRole('button', { name: /Weitere Wege/ }).click()
	await expect(page.getByRole('link', { name: /Fortsetzen/ })).toBeVisible()
})

test('lists every started Weg under "Ihre Wege" in the header, on any page', async ({ page }) => {
	const now = Date.now()
	await seedVisits(page, {
		'wissensstadt/rundgaenge/besuch-im-zentrum/am-zentrum': now - 3 * DAY,
		'wissensstadt/leitthema/einstimmung-zur-zukunftsgestaltung': now - 1 * DAY,
	})

	await page.goto('/wissensstadt/stadt')

	await page.getByRole('button', { name: /Ihre Wege/ }).click()
	await expect(page.getByRole('link', { name: /Fortsetzen/ })).toBeVisible()
	await expect(page.getByRole('link', { name: /Weiterlesen/ })).toBeVisible()
})

test('is the plain Erstbesuch, with no "Ihre Wege" and no layout shift, without progress', async ({
	page,
}) => {
	await page.goto('/wissensstadt')
	const firstHeight = await page.evaluate(() => document.body.getBoundingClientRect().height)
	await expect(startHero(page).getByRole('link', { name: 'Rundgang starten' })).toBeVisible()
	await expect(page.getByRole('button', { name: /Ihre Wege/ })).not.toBeVisible()

	// A second, independent load of the same no-progress state: `localStorage`
	// persists across navigations in the same browser context, so seeding a
	// Lesezeichen in between would carry into it.
	await page.goto('/wissensstadt')
	const secondHeight = await page.evaluate(() => document.body.getBoundingClientRect().height)

	expect(secondHeight).toBe(firstHeight)
})

test('stays Erstbesuch, without an error, for unknown document IDs and broken visit times', async ({
	page,
}) => {
	const errors: Error[] = []
	page.on('pageerror', (error) => errors.push(error))
	await seedVisits(page, {
		'wissensstadt/rundgaenge/besuch-im-zentrum/entfernte-station': Date.now(),
		'rundgaenge/besuch-im-zentrum/am-zentrum': Date.now(),
		'wissensstadt/leitthema/einstimmung-zur-zukunftsgestaltung': Date.now() + DAY,
	})

	await page.goto('/wissensstadt', { waitUntil: 'networkidle' })

	await expect(startHero(page).getByRole('link', { name: 'Rundgang starten' })).toBeVisible()
	await expect(page.getByRole('button', { name: /Ihre Wege/ })).not.toBeVisible()
	expect(errors).toEqual([])
})

test('stays Erstbesuch for a Viertel-only visitor: no Lesezeichen, no "Ihre Wege"', async ({
	page,
}) => {
	// A stored visit to a page that is neither a Rundgang Station nor a
	// Themen-Weg Kapitel (a Viertel, here).
	await seedVisits(page, { 'wissensstadt/stadt/annaeherung': Date.now() })

	await page.goto('/wissensstadt')

	await expect(startHero(page).getByRole('link', { name: 'Rundgang starten' })).toBeVisible()
	await expect(page.getByRole('button', { name: /Ihre Wege/ })).not.toBeVisible()
})
