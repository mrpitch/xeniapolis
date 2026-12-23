import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

import type { Locator, Page } from 'playwright/test'
import { expect, test } from 'playwright/test'

// Playwright check for the Suche dialog's accessibility pattern (issue #282, on top of #281's
// open/query/results): the shortcut, Escape and focus return, the focus trap, arrow keys and
// Enter without a pointer, the live region, roles and accessible names, reduced motion, the 390
// layout with the on-screen keyboard, and contrast. Source of truth: Figma T18 · Suche ·
// Entscheidung und Verhalten (ADR-0006). Against the static export served by `pnpm serve:out`
// (playwright.config.ts starts it); `pnpm test:e2e` runs `pnpm build` first.

test('Escape closes the dialog and returns focus to the Suche button that opened it', async ({
	page,
}) => {
	await page.goto('/wissensstadt')
	const trigger = page.getByRole('button', { name: 'Suche öffnen' })
	await trigger.click()
	const dialog = page.getByRole('dialog', { name: 'Suche' })
	await expect(dialog).toBeVisible()

	await page.keyboard.press('Escape')

	await expect(dialog).not.toBeVisible()
	await expect(trigger).toBeFocused()
})

test('Escape returns focus to the Suche button even when the Ctrl/Cmd+K shortcut opened it', async ({
	page,
}) => {
	await page.goto('/wissensstadt')
	await page.keyboard.press('ControlOrMeta+k')
	const dialog = page.getByRole('dialog', { name: 'Suche' })
	await expect(dialog).toBeVisible()

	await page.keyboard.press('Escape')

	await expect(dialog).not.toBeVisible()
	// Nothing had focus before the shortcut fired, so this proves the dialog returns focus to
	// its own opener button rather than to whatever (if anything) was previously focused.
	await expect(page.getByRole('button', { name: 'Suche öffnen' })).toBeFocused()
})

test('traps Tab inside the dialog: input, Leeren, Mehr anzeigen, then back to the input', async ({
	page,
}) => {
	await page.goto('/wissensstadt')
	await page.getByRole('button', { name: 'Suche öffnen' }).click()
	const dialog = page.getByRole('dialog', { name: 'Suche' })
	const input = dialog.getByRole('combobox')
	await expect(input).toBeFocused()

	await input.fill('Begegnung')
	await expect(dialog.getByRole('button', { name: 'Mehr anzeigen' })).toBeVisible()

	await page.keyboard.press('Tab')
	await expect(dialog.getByRole('button', { name: 'Suche leeren' })).toBeFocused()

	await page.keyboard.press('Tab')
	await expect(dialog.getByRole('button', { name: 'Mehr anzeigen' })).toBeFocused()

	await page.keyboard.press('Tab')
	await expect(input).toBeFocused()
})

test('below 640, traps Tab through Schließen too: input, Leeren, Mehr anzeigen, Schließen, then back', async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await page.goto('/wissensstadt')
	await page.getByRole('button', { name: 'Suche öffnen' }).click()
	const dialog = page.getByRole('dialog', { name: 'Suche' })
	const input = dialog.getByRole('combobox')
	await expect(input).toBeFocused()

	await input.fill('Begegnung')
	await expect(dialog.getByRole('button', { name: 'Mehr anzeigen' })).toBeVisible()

	await page.keyboard.press('Tab')
	await expect(dialog.getByRole('button', { name: 'Suche leeren' })).toBeFocused()

	await page.keyboard.press('Tab')
	await expect(dialog.getByRole('button', { name: 'Mehr anzeigen' })).toBeFocused()

	await page.keyboard.press('Tab')
	await expect(dialog.getByRole('button', { name: 'Suche schließen' })).toBeFocused()

	await page.keyboard.press('Tab')
	await expect(input).toBeFocused()
})

test('opens from the "/" shortcut when no field has focus', async ({ page }) => {
	await page.goto('/wissensstadt')
	const dialog = page.getByRole('dialog', { name: 'Suche' })
	await expect(dialog).not.toBeVisible()

	await page.keyboard.press('/')

	await expect(dialog).toBeVisible()
	await expect(dialog.getByRole('combobox')).toBeFocused()
})

test('arrow keys move the active option and Enter opens it, with no pointer involved', async ({
	page,
}) => {
	await page.goto('/wissensstadt')
	await page.keyboard.press('ControlOrMeta+k')
	const dialog = page.getByRole('dialog', { name: 'Suche' })
	const input = dialog.getByRole('combobox')

	await input.fill('Begegnung')
	await expect(dialog.getByRole('option').first()).toBeVisible()

	await page.keyboard.press('ArrowDown')
	const activeId = await input.getAttribute('aria-activedescendant')
	expect(activeId).toBeTruthy()
	const activeOption = page.locator(`#${activeId}`)
	const href = await activeOption.getAttribute('href')
	expect(href).toBeTruthy()

	await page.keyboard.press('Enter')

	await expect(page).toHaveURL(href ?? '')
	await expect(dialog).not.toBeVisible()
})

test('result rows are not tab stops: arrow keys move aria-activedescendant while focus stays in the field', async ({
	page,
}) => {
	await page.goto('/wissensstadt')
	await page.getByRole('button', { name: 'Suche öffnen' }).click()
	const dialog = page.getByRole('dialog', { name: 'Suche' })
	const input = dialog.getByRole('combobox')

	await input.fill('Begegnung')
	await expect(dialog.getByRole('option').first()).toBeVisible()

	await page.keyboard.press('ArrowDown')
	await page.keyboard.press('ArrowDown')

	await expect(input).toBeFocused()
	for (const option of await dialog.getByRole('option').all()) {
		await expect(option).not.toBeFocused()
	}
})

test('exposes roles and accessible names for the field, the list and the live region', async ({
	page,
}) => {
	await page.goto('/wissensstadt')
	await page.getByRole('button', { name: 'Suche öffnen' }).click()
	const dialog = page.getByRole('dialog', { name: 'Suche' })

	const input = dialog.getByRole('combobox', { name: 'Suchbegriff' })
	await expect(input).toBeVisible()

	await input.fill('Begegnung')
	const listbox = dialog.getByRole('listbox', { name: 'Suchergebnisse' })
	await expect(listbox).toBeVisible()

	// Every option gets its accessible name from its own content (type, place, title and
	// excerpt), not an explicit aria-label, so a non-empty name proves that content resolved.
	const firstOption = listbox.getByRole('option').first()
	await expect(firstOption).toBeVisible()
	expect((await firstOption.textContent())?.trim()).toBeTruthy()

	await expect(dialog.getByRole('status')).toHaveAttribute('aria-live', 'polite')
})

test('announces the result count and the empty state through the live region', async ({ page }) => {
	await page.goto('/wissensstadt')
	await page.getByRole('button', { name: 'Suche öffnen' }).click()
	const dialog = page.getByRole('dialog', { name: 'Suche' })
	const status = dialog.getByRole('status')
	await expect(status).toHaveAttribute('aria-live', 'polite')

	await dialog.getByRole('combobox').fill('Begegnung')
	await expect(status).toHaveText(/^\d+ Treffer für „Begegnung“$/)

	await dialog.getByRole('combobox').fill('qqzzxxnonexistentgibberish')
	await expect(status).toHaveText('Keine Treffer für „qqzzxxnonexistentgibberish“')
})

test('the dialog animates by default, so the reduced-motion 0s below is a real override', async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' })
	await page.goto('/wissensstadt')
	await page.getByRole('button', { name: 'Suche öffnen' }).click()
	const dialog = page.getByRole('dialog', { name: 'Suche' })
	await expect(dialog).toBeVisible()

	expect(await dialog.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe('0.15s')
})

test('opens and closes with no animation under prefers-reduced-motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.goto('/wissensstadt')

	await page.getByRole('button', { name: 'Suche öffnen' }).click()
	const dialog = page.getByRole('dialog', { name: 'Suche' })
	await expect(dialog).toBeVisible()

	const popupTransition = await dialog.evaluate((el) => getComputedStyle(el).transitionDuration)
	expect(popupTransition).toBe('0s')

	const backdropTransition = await page
		.locator('[data-slot="dialog-backdrop"]')
		.evaluate((el) => getComputedStyle(el).transitionDuration)
	expect(backdropTransition).toBe('0s')
})

test('holds its layout at 390 with the on-screen keyboard open', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await page.goto('/wissensstadt')
	await page.getByRole('button', { name: 'Suche öffnen' }).click()
	const dialog = page.getByRole('dialog', { name: 'Suche' })
	await expect(dialog).toBeVisible()

	// The on-screen keyboard takes about 290px of the visual viewport (Figma T18 · Suche ·
	// Entscheidung und Verhalten, "Layout and tokens"). Shrinking the viewport the same way
	// exercises the dialog's `h-dvh` sizing without a real device.
	await page.setViewportSize({ width: 390, height: 844 - 290 })

	const box = await dialog.boundingBox()
	expect(box?.height).toBeLessThanOrEqual(844 - 290)
	await expect(dialog.getByRole('combobox')).toBeInViewport()
})

// WCAG 2.1 relative luminance and contrast ratio (the axe scan below covers the rest), used to check the two
// text colours the dialog actually renders (Graphit/foreground, Bleigrau/muted-foreground) against
// its own background in each mode, and the Petrol focus/active-option colour as a UI component.
function relativeLuminance([r, g, b]: readonly [number, number, number]): number {
	const [rs, gs, bs] = [r, g, b].map((channel) => {
		const s = channel / 255
		return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
	})
	return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs
}

function contrastRatio(a: readonly [number, number, number], b: readonly [number, number, number]) {
	const [lighter, darker] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x)
	return (lighter + 0.05) / (darker + 0.05)
}

// Tailwind v4's tokens compute to `lab()`/`oklch()`, not `rgb()`; a 1x1 canvas asks the browser
// itself to resolve whatever colour function to sRGB, instead of parsing the CSS string by hand.
type ColorProperty = 'color' | 'backgroundColor' | 'borderLeftColor' | 'borderBottomColor'

async function srgbOf(
	locator: Locator,
	property: ColorProperty,
): Promise<[number, number, number]> {
	const [r, g, b] = await locator.evaluate((el, cssProperty: ColorProperty) => {
		const canvas = document.createElement('canvas')
		canvas.width = 1
		canvas.height = 1
		const ctx = canvas.getContext('2d')
		if (!ctx) throw new Error('2D canvas context unavailable')
		ctx.fillStyle = getComputedStyle(el)[cssProperty]
		ctx.fillRect(0, 0, 1, 1)
		return Array.from(ctx.getImageData(0, 0, 1, 1).data)
	}, property)
	return [r, g, b]
}

for (const colorScheme of ['light', 'dark'] as const) {
	test(`meets WCAG AA text contrast in ${colorScheme} mode`, async ({ page }) => {
		await page.emulateMedia({ colorScheme })
		await page.goto('/wissensstadt')
		await page.getByRole('button', { name: 'Suche öffnen' }).click()
		const dialog = page.getByRole('dialog', { name: 'Suche' })
		await dialog.getByRole('combobox').fill('Begegnung')

		const firstOption = dialog.getByRole('option').first()
		await expect(firstOption).toBeVisible()

		const popoverBackground = await srgbOf(dialog, 'backgroundColor')

		// Graphit (foreground): the result title.
		const titleColor = await srgbOf(
			firstOption.locator('span.font-heading, span.font-serif').first(),
			'color',
		)
		expect(contrastRatio(titleColor, popoverBackground)).toBeGreaterThanOrEqual(4.5)

		// Highlight: Pagefind's <mark> in the excerpt is Graphit on the option's own background.
		const mark = firstOption.locator('mark').first()
		await expect(mark).toBeVisible()
		const markColor = await srgbOf(mark, 'color')
		expect(
			contrastRatio(markColor, await srgbOf(firstOption, 'backgroundColor')),
		).toBeGreaterThanOrEqual(4.5)

		// Bleigrau (muted-foreground): the live status row.
		const statusColor = await srgbOf(dialog.getByRole('status'), 'color')
		expect(contrastRatio(statusColor, popoverBackground)).toBeGreaterThanOrEqual(4.5)

		// Petrol (primary): the active option's left bar, a UI component against its own
		// (Pappe/muted) background rather than body text, so the 3:1 non-text threshold applies.
		// The first result is already the active option once results load (search-dialog.tsx).
		const activeBackground = await srgbOf(firstOption, 'backgroundColor')
		const activeBarColor = await srgbOf(firstOption, 'borderLeftColor')
		expect(contrastRatio(activeBarColor, activeBackground)).toBeGreaterThanOrEqual(3)

		// Petrol again: the input row's own focus ring line (Figma: "Focus indicator: 2px ring
		// line under the input row"), a UI component against the dialog's background.
		const inputRow = dialog.locator('div:has(> [role="combobox"])')
		const focusRingColor = await srgbOf(inputRow, 'borderBottomColor')
		expect(contrastRatio(focusRingColor, popoverBackground)).toBeGreaterThanOrEqual(3)
	})
}

test('result option names carry type, place and title without leaking Pagefind meta syntax', async ({
	page,
}) => {
	await page.goto('/wissensstadt')
	await page.getByRole('button', { name: 'Suche öffnen' }).click()
	const dialog = page.getByRole('dialog', { name: 'Suche' })
	await dialog.getByRole('combobox').fill('Inszenierung')
	await expect(dialog.getByRole('option').first()).toBeVisible()

	for (const option of await dialog.getByRole('option').all()) {
		expect(await option.innerText()).not.toMatch(/place:|type:/)
	}
	await expect(dialog.getByRole('option').first()).toContainText('Abschnitt')
	await expect(dialog.getByRole('option').first()).toContainText('Wertschöpfung')
})

// Automated axe scan of the open layer (dialog with results, plus the empty state) in both modes.
// axe-core is injected as a script so it needs no Playwright wrapper package. The page behind the
// modal dialog is inert, so the scan is scoped to the dialog; WCAG 2.x A/AA and best-practice tags.
const axeSource = readFileSync(
	createRequire(import.meta.url).resolve('axe-core/axe.min.js'),
	'utf8',
)

type AxeViolation = {
	id: string
	impact: string | null
	help: string
	nodes: { target: unknown }[]
}
interface AxeApi {
	run: (context: unknown, options: unknown) => Promise<{ violations: AxeViolation[] }>
}

async function runAxe(page: Page): Promise<AxeViolation[]> {
	await page.evaluate(axeSource)
	return page.evaluate(async () => {
		const axe = (window as unknown as { axe: AxeApi }).axe
		const result = await axe.run(
			{ include: [['[role="dialog"]']] },
			{
				runOnly: {
					type: 'tag',
					values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
				},
			},
		)
		return result.violations.map(({ id, impact, help, nodes }) => ({
			id,
			impact,
			help,
			nodes: nodes.map(({ target }) => ({ target })),
		}))
	})
}

for (const colorScheme of ['light', 'dark'] as const) {
	for (const state of ['hint', 'results', 'empty'] as const) {
		test(`axe finds no violations in the open dialog, ${state}, ${colorScheme} mode`, async ({
			page,
		}) => {
			await page.emulateMedia({ colorScheme })
			await page.goto('/wissensstadt')
			await page.getByRole('button', { name: 'Suche öffnen' }).click()
			const dialog = page.getByRole('dialog', { name: 'Suche' })
			const input = dialog.getByRole('combobox')
			if (state === 'results') {
				await input.fill('Begegnung')
				await expect(dialog.getByRole('option').first()).toBeVisible()
			} else if (state === 'empty') {
				await input.fill('qqzzxxnonexistentgibberish')
				await expect(dialog.getByRole('status')).toHaveText(/Keine Treffer/)
			} else {
				await expect(input).toBeFocused()
			}
			// Scan the settled dialog, not a frame of its 150ms fade-in (axe reads mid-fade colours).
			await expect.poll(() => dialog.evaluate((el) => getComputedStyle(el).opacity)).toBe('1')

			const violations = await runAxe(page)
			expect(violations, JSON.stringify(violations, null, 2)).toEqual([])
		})
	}
}

// Chromium's accessibility tree for the open dialog: the automated stand-in for what a screen
// reader is handed (roles, names, states). Not a replacement for the manual checklist in
// .epic-notes/282.md.
test('the accessibility tree of the open dialog matches the intended structure', async ({
	page,
}) => {
	await page.goto('/wissensstadt')
	await page.getByRole('button', { name: 'Suche öffnen' }).click()
	const dialog = page.getByRole('dialog', { name: 'Suche' })
	await dialog.getByRole('combobox').fill('Inszenierung')
	await expect(dialog.getByRole('option').first()).toBeVisible()

	await expect(dialog).toMatchAriaSnapshot(`
		- dialog "Suche":
		  - combobox "Suchbegriff" [expanded]
		  - button "Suche leeren"
		  - status
		  - listbox "Suchergebnisse":
		    - option /Abschnitt.*Wertschöpfung/
		  - button "Mehr anzeigen"
	`)
})
