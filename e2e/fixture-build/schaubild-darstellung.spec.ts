import { expect, type Page, test } from 'playwright/test'

import { contrastRatio, toSrgb } from '../contrast'
import { runAxe } from '../run-axe'

// A Schaubild in the dark Darstellung (issue #375). The first sheet has a node of every kind of the
// Kartei drawing, each with the kind as its ID, and `worte`, a `text`, and `omega`, another one that lies on the black form; the
// second has a Lesegang.
const SCHAUBILDER = '/atelier-fuer-innovationen/die-bank/schaubilder'
const ZEICHEN = `${SCHAUBILDER}/abbildung-2-die-zeichen`
const LESEGANG = `${SCHAUBILDER}/abbildung-1-die-bank-im-park`
const VERWEISE = '/atelier-fuer-innovationen/haus-am-hang/schaubilder/abbildung-1-der-gro-e-plan'

// What WCAG 2.2 AA asks of words. axe can't see the ground of words that lie on an SVG form, so
// the drawing is measured here.
const MIN_WORD_CONTRAST = 4.5
// What it asks of the parts of a picture.
const MIN_LINE_CONTRAST = 3
// How far apart two colours are at least that tell kinds apart, of 441 from black to white.
const MIN_DISTANCE = 30

// The plain boxes that only their colours tell apart. Left out are the kinds that share the colours of
// one of them: `halt`, `marke` and `zaehler` those of `begriff`, `kuerzel` those of `dunkel`, `folie`
// those of `feld`. Form, typeface, size or line width tells these apart.
const BOXES = [
	'bahn',
	'querung',
	'feld',
	'rahmen',
	'begriff',
	'etikett',
	'akzent',
	'dunkel',
	'form',
]

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const legend = (page: Page) => page.locator('[data-slot="legende"]')

async function open(page: Page, path = ZEICHEN) {
	await page.goto(path)
	await expect(page.locator('[data-slot="buehne"]')).toHaveAttribute('tabindex', '0')
}

// Or a page that stays light would pass every check of the dark one.
async function expectDarstellung(page: Page, name: 'light' | 'dark') {
	await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${name}\\b`))
}

async function unfoldLegend(page: Page) {
	await legend(page)
		.getByRole('button', { name: /^Legende/ })
		.click()
	await expect(legend(page).getByRole('group')).toBeVisible()
}

// The colours of every node on the stage as the browser computes them.
function nodeColours(page: Page) {
	return page.locator('[data-slot="buehne"] [role="img"] [data-node]').evaluateAll((nodes) =>
		nodes.map((node) => {
			const form = node.querySelector('path, line, image, rect')
			const words = node.querySelector('foreignObject span')
			if (!form) throw new Error('a node without a form')
			const { fill, stroke, filter, opacity } = getComputedStyle(form)
			return {
				id: node.getAttribute('data-node') ?? '',
				fill,
				stroke,
				filter,
				opacity,
				words: words && getComputedStyle(words).color,
			}
		}),
	)
}

async function contrast(page: Page, one: string, other: string) {
	return contrastRatio(await toSrgb(page, one), await toSrgb(page, other))
}

// Whether two fills or two lines look unlike.
async function isApart(page: Page, one: string, other: string) {
	if (one === 'none' || other === 'none') return one !== other
	const [first, second] = [await toSrgb(page, one), await toSrgb(page, other)]
	return Math.hypot(...first.map((value, index) => value - second[index])) >= MIN_DISTANCE
}

// The colour a token has now.
function token(page: Page, name: string) {
	return page.evaluate((property) => {
		const probe = document.createElement('span')
		probe.style.color = `var(--${property})`
		document.body.append(probe)
		const { color } = getComputedStyle(probe)
		probe.remove()
		return color
	}, name)
}

for (const colorScheme of ['light', 'dark'] as const) {
	test.describe(`in the ${colorScheme} Darstellung`, () => {
		test.use({ colorScheme, reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } })

		test('the words of every kind can be read on their ground', async ({ page }) => {
			await open(page)
			await expectDarstellung(page, colorScheme)
			const sheet = await token(page, 'background')
			const nodes = await nodeColours(page)
			const withWords = nodes.filter(({ words }) => words)
			expect(withWords.map(({ id }) => id)).toEqual([
				'bahn',
				'querung',
				'halt',
				'marke',
				'worte',
				'feld',
				'rahmen',
				'begriff',
				'etikett',
				'kuerzel',
				'zaehler',
				'akzent',
				'dunkel',
				'omega',
				'form',
			])
			const black = nodes.find(({ id }) => id === 'dunkel')?.fill ?? ''
			for (const { id, fill, words } of withWords) {
				const below = id === 'omega' ? black : sheet
				const ground = fill === 'none' ? below : fill
				expect(await contrast(page, words ?? '', ground), id).toBeGreaterThanOrEqual(
					MIN_WORD_CONTRAST,
				)
			}
		})

		test('kinds told by their colours alone differ in fill or line', async ({ page }) => {
			await open(page)
			await expectDarstellung(page, colorScheme)
			const boxes = (await nodeColours(page)).filter(({ id }) => BOXES.includes(id))
			expect(boxes).toHaveLength(BOXES.length)
			const alike: string[] = []
			for (const [index, one] of boxes.entries()) {
				for (const other of boxes.slice(index + 1)) {
					const differs =
						(await isApart(page, one.fill, other.fill)) ||
						(await isApart(page, one.stroke, other.stroke))
					if (!differs) alike.push(`${one.id} and ${other.id}`)
				}
			}
			expect(alike).toEqual([])
		})

		test('a frame is told from a road by its line', async ({ page }) => {
			await open(page)
			await expectDarstellung(page, colorScheme)
			const nodes = await nodeColours(page)
			const [road, frame] = ['bahn', 'rahmen'].map((id) => {
				const node = nodes.find((one) => one.id === id)
				if (!node) throw new Error(`no ${id}`)
				return node
			})
			expect(road.stroke).toBe('none')
			expect(frame.stroke).not.toBe('none')
			expect(await contrast(page, frame.stroke, road.fill)).toBeGreaterThanOrEqual(
				MIN_LINE_CONTRAST,
			)
			expect(await contrast(page, frame.stroke, frame.fill)).toBeGreaterThanOrEqual(
				MIN_LINE_CONTRAST,
			)
		})

		test('frame, marks, legend, plan and card have the colours of the Darstellung', async ({
			page,
		}) => {
			await open(page, `${LESEGANG}#blickpunkt-2`)
			await expectDarstellung(page, colorScheme)
			await unfoldLegend(page)
			await button(page, 'Vergrößern').click()
			await expect(page.locator('[data-slot="blatt-plan"]')).toBeVisible()

			const [background, card, foreground, primary, border] = await Promise.all(
				['background', 'card', 'foreground', 'primary', 'border'].map((name) => token(page, name)),
			)
			const has = async (selector: string, property: string, value: string) =>
				expect(page.locator(selector).first(), selector).toHaveCSS(property, value)
			await has('[data-slot="buehne"] [role="img"] svg > rect', 'fill', background)
			await has('[data-slot="blatt-plan"] [data-slot="zeichnung"] svg > rect', 'fill', background)
			for (const selector of [
				'[data-slot="legende"] > div',
				'[data-slot="blatt-plan"] > div',
				'[data-slot="lesekarte"]',
			]) {
				await has(selector, 'background-color', card)
				await has(selector, 'border-top-color', border)
			}
			await has('[data-slot="blickpunkt-rahmen"]', 'border-top-color', primary)
			await has('[data-slot="blatt-plan-ausschnitt"]', 'border-top-color', foreground)
			await has('[data-slot="blickpunkt-marken"] > span', 'background-color', primary)
			await has('[data-slot="blickpunkt-naechster"] > span', 'background-color', card)
			await has('[data-slot="blickpunkt-naechster"] > span', 'border-top-color', primary)
		})

		test('a chosen label, its word and its place in the list are Petrol', async ({ page }) => {
			await open(page, `${LESEGANG}#blickpunkt-1`)
			await expectDarstellung(page, colorScheme)
			await page
				.locator('[data-slot="lesekarte"] [data-slot="wort"]')
				.getByText('Das Beet', { exact: true })
				.click()
			const primary = await token(page, 'primary')
			await expect(page.locator('[data-slot="beschriftung-licht"]').first()).toHaveCSS(
				'border-top-color',
				primary,
			)
			await expect(page.locator('[data-slot="wort"][aria-pressed="true"]')).toHaveCSS(
				'background-color',
				primary,
			)
			await expect(page.locator('[data-slot="fundstellen"] button[aria-current="step"]')).toHaveCSS(
				'border-top-color',
				primary,
			)
		})

		test('every kind has a sign of its own in the legend', async ({ page }) => {
			await open(page)
			await expectDarstellung(page, colorScheme)
			await unfoldLegend(page)
			const signs = legend(page).locator('[data-slot="kartei-zeichen"]')
			await expect(signs).toHaveCount(18)
			const pictures = new Set<string>()
			for (const sign of await signs.all()) {
				pictures.add((await sign.screenshot()).toString('base64'))
			}
			expect(pictures.size).toBe(18)
		})

		test('the outline of a Verweis has the colours of the Darstellung', async ({ page }) => {
			await open(page, VERWEISE)
			await expectDarstellung(page, colorScheme)
			await page.getByRole('button', { name: /^Verweise/ }).click()
			await expect(page.locator('[data-slot="verweis-marken"] button > span').first()).toHaveCSS(
				'border-top-color',
				await token(page, 'primary'),
			)
		})

		for (const width of [390, 1440]) {
			test(`axe finds no violations with every kind on the sheet, ${width}px`, async ({ page }) => {
				await page.setViewportSize({ width, height: 900 })
				await open(page)
				await expectDarstellung(page, colorScheme)
				await unfoldLegend(page)
				expect(await runAxe(page, 'html')).toEqual([])
				await button(page, 'Vergrößern').click()
				await expect(page.locator('[data-slot="blatt-plan"]')).toBeVisible()
				expect(await runAxe(page, 'html'), 'with the plan').toEqual([])
			})
		}
	})
}

test('the Kartei drawing follows the Darstellung, the original does not', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.emulateMedia({ colorScheme: 'light' })
	await open(page)
	const sheet = page.locator('[data-slot="buehne"] [role="img"] svg > rect')
	const picture = page.locator('[data-slot="buehne"] [role="img"] [data-node="bild"] image')

	async function look() {
		return {
			sheet: await sheet.evaluate((rect) => getComputedStyle(rect).fill),
			nodes: await nodeColours(page),
		}
	}
	async function changeTo(name: 'Dunkel' | 'Hell') {
		await page.getByRole('button', { name: 'Darstellung' }).click()
		await page.getByRole('menuitemradio', { name }).click()
		await expectDarstellung(page, name === 'Dunkel' ? 'dark' : 'light')
	}

	const karteiLight = await look()
	await expect(picture).not.toHaveCSS('filter', /brightness/)
	await changeTo('Dunkel')
	const karteiDark = await look()
	expect(karteiDark.sheet).not.toBe(karteiLight.sheet)
	for (const [index, node] of karteiDark.nodes.entries()) {
		const before = karteiLight.nodes[index]
		// A line and a picture have no fill of their own.
		if (node.fill !== 'none' && !['linie', 'bild'].includes(node.id)) {
			expect(node.fill, `the fill of ${node.id}`).not.toBe(before.fill)
		}
		if (node.stroke !== 'none') {
			expect(node.stroke, `the line of ${node.id}`).not.toBe(before.stroke)
		}
		if (node.words) expect(node.words, `the words of ${node.id}`).not.toBe(before.words)
	}
	// A white picture would glare on the dark sheet.
	await expect(picture).toHaveCSS('filter', /brightness/)

	await button(page, 'Original').click()
	await expect(sheet).toHaveCSS('fill', 'rgb(255, 248, 220)')
	const originalDark = await look()
	await changeTo('Hell')
	expect(await look()).toEqual(originalDark)
	await expect(picture).toHaveCSS('filter', 'none')
})
