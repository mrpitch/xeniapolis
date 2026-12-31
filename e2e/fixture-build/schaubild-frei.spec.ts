import { expect, type Page, test } from 'playwright/test'

import { runAxe } from '../run-axe'

// The switch between the Lesegang and "Frei", and the way back to a Blickpunkt from another
// Schaubild (issue #370). "Die Bank bei Nacht" lies in "Der Platz am Abend", which has the Lesegang.
const SCHAUBILDER = '/atelier-fuer-innovationen/die-bank/schaubilder'
const PLATZ = `${SCHAUBILDER}/der-platz-am-abend`
const NACHT = `${SCHAUBILDER}/die-bank-bei-nacht`
const HAUS_SCHAUBILDER = '/atelier-fuer-innovationen/haus-am-hang/schaubilder'

test.use({ contextOptions: { reducedMotion: 'reduce' } })

const stage = (page: Page) => page.locator('[data-slot="buehne"]')
const drawing = (page: Page) => stage(page).locator('[data-slot="zeichnung"][role="img"]')
const node = (page: Page, id: string) => drawing(page).locator(`[data-node="${id}"]`)
const card = (page: Page) => page.locator('[data-slot="lesekarte"]')
const marks = (page: Page) => page.locator('[data-slot="blickpunkt-marken"]')
const way = (page: Page, name: 'Lesegang' | 'Frei') =>
	page.getByRole('group', { name: 'Weg durch das Bild' }).getByRole('button', { name, exact: true })
const tabs = (page: Page) =>
	page.getByRole('navigation', { name: 'Zusammengehörige Schaubilder' }).getByRole('link')
const tag = (page: Page) =>
	page.getByRole('link', { name: 'Schaubild 2 öffnen: Die Bank bei Nacht', exact: true })
const blickpunkt = (page: Page) =>
	card(page).locator('[data-slot="blickpunkt"][aria-current="step"]').getByRole('heading')

async function isReady(page: Page) {
	await expect(stage(page)).toHaveAttribute('tabindex', '0')
}

async function open(page: Page, address: string) {
	await page.goto(address)
	await isReady(page)
}

test('"Frei" takes frame, emphasis and card away and shows the whole sheet', async ({ page }) => {
	await open(page, `${PLATZ}#blickpunkt-1`)
	await expect(way(page, 'Lesegang')).toHaveAttribute('aria-pressed', 'true')
	await expect(node(page, 'pfad')).toHaveCSS('opacity', '0.15')
	await expect(node(page, 'kiosk')).toBeHidden()

	await way(page, 'Frei').click()
	await expect(way(page, 'Frei')).toHaveAttribute('aria-pressed', 'true')
	await expect(way(page, 'Lesegang')).toHaveAttribute('aria-pressed', 'false')
	await expect(marks(page)).toHaveCount(0)
	await expect(card(page)).toBeHidden()
	for (const id of ['laterne', 'kiosk', 'pfad']) {
		await expect(node(page, id)).toBeVisible()
		await expect(node(page, id)).toHaveCSS('opacity', '1')
	}
	await expect(page.locator('[data-slot="zoomstufe"]')).toHaveText('Eingepasst')
})

test('back in the Lesegang the Blickpunkt that was left is there, wherever the reader went', async ({
	page,
}) => {
	await open(page, `${PLATZ}#blickpunkt-2`)
	const view = (await drawing(page).getAttribute('viewBox')) ?? ''
	await way(page, 'Frei').click()
	await expect(drawing(page)).not.toHaveAttribute('viewBox', view)
	await stage(page).focus()
	for (let step = 0; step < 3; step++) await page.keyboard.press('+')
	// The arrow keys move the sheet now, without Shift.
	const zoomed = (await drawing(page).getAttribute('viewBox')) ?? ''
	await page.keyboard.press('ArrowRight')
	await expect(drawing(page)).not.toHaveAttribute('viewBox', zoomed)
	await expect(page).toHaveURL(`${PLATZ}#blickpunkt-2`)

	await way(page, 'Lesegang').click()
	await expect(blickpunkt(page)).toHaveText('Der Kiosk')
	await expect(marks(page).locator('[data-slot="blickpunkt-rahmen"]')).toBeVisible()
	await expect(node(page, 'laterne')).toHaveCSS('opacity', '0.15')
	await expect(drawing(page)).toHaveAttribute('viewBox', view)
	await stage(page).focus()
	await page.keyboard.press('ArrowLeft')
	await expect(blickpunkt(page)).toHaveText('Die Laterne')
})

test('the switch releases a picked sign and a picked Verweis', async ({ page }) => {
	await open(page, `${PLATZ}#blickpunkt-1`)
	await page.getByRole('button', { name: /^Legende/ }).click()
	await page.getByRole('button', { name: 'Bahn', exact: true }).click()
	await expect(node(page, 'laterne')).toHaveCSS('opacity', '0.15')
	await way(page, 'Frei').click()
	await expect(node(page, 'laterne')).toHaveCSS('opacity', '1')
	await page.getByRole('button', { name: 'Bahn', exact: true }).click()
	await expect(node(page, 'laterne')).toHaveCSS('opacity', '0.15')
	await way(page, 'Lesegang').click()
	await expect(node(page, 'laterne')).toHaveCSS('opacity', '1')
	await expect(node(page, 'pfad')).toHaveCSS('opacity', '0.15')

	await open(page, `${HAUS_SCHAUBILDER}/der-hammer-im-plan#blickpunkt-1`)
	await page.getByRole('button', { name: /^Verweise \(/ }).click()
	const pick = page.locator('[data-slot="verweis-liste"]').getByRole('button').first()
	await pick.click()
	await expect(pick).toHaveAttribute('aria-pressed', 'true')
	await way(page, 'Frei').click()
	await expect(pick).toHaveAttribute('aria-pressed', 'false')
	await expect(marks(page)).toHaveCount(0)
})

test('an address that names another Blickpunkt ends "Frei"', async ({ page }) => {
	await open(page, `${PLATZ}#blickpunkt-1`)
	await way(page, 'Frei').click()
	await page.evaluate(() => {
		window.location.hash = '#blickpunkt-2'
	})
	await expect(way(page, 'Lesegang')).toHaveAttribute('aria-pressed', 'true')
	await expect(blickpunkt(page)).toHaveText('Der Kiosk')
})

test('a Schaubild without a Lesegang has no switch', async ({ page }) => {
	await open(page, `${HAUS_SCHAUBILDER}/abbildung-1-der-gro-e-plan`)
	await expect(page.getByRole('group', { name: 'Weg durch das Bild' })).toHaveCount(0)
})

const WAYS = [
	['a tab', (page: Page) => tabs(page).nth(1)],
	['the tag of a miniature', tag],
] as const

for (const [name, link] of WAYS) {
	test(`after ${name} the tab of the origin leads back to the Blickpunkt, also after a reload`, async ({
		page,
	}) => {
		await open(page, PLATZ)
		// By a step and not by the address: the links follow it.
		await page.keyboard.press('ArrowRight')
		await expect(blickpunkt(page)).toHaveText('Die Laterne')
		await link(page).click()
		const address = `${NACHT}?von=der-platz-am-abend&von-blickpunkt=1`
		await expect(page).toHaveURL(address)
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Die Bank bei Nacht')
		await expect(tabs(page).nth(0)).toHaveAttribute('href', `${PLATZ}#blickpunkt-1`)

		await page.reload()
		await isReady(page)
		await expect(page).toHaveURL(address)
		await tabs(page).nth(0).click()
		await expect(page).toHaveURL(`${PLATZ}#blickpunkt-1`)
		await expect(blickpunkt(page)).toHaveText('Die Laterne')
		await expect(marks(page)).toHaveCount(1)
	})
}

test('the Blickpunkt left for "Frei" is the one to come back to', async ({ page }) => {
	await open(page, `${PLATZ}#blickpunkt-2`)
	await way(page, 'Frei').click()
	await tabs(page).nth(1).click()
	await expect(page).toHaveURL(`${NACHT}?von=der-platz-am-abend&von-blickpunkt=2`)
	await tabs(page).nth(0).click()
	await expect(way(page, 'Lesegang')).toHaveAttribute('aria-pressed', 'true')
	await expect(blickpunkt(page)).toHaveText('Der Kiosk')
})

test('the list of the Verweise leads back to the Blickpunkt too', async ({ page }) => {
	await open(
		page,
		`${HAUS_SCHAUBILDER}/abbildung-1-der-gro-e-plan?von=der-hammer-im-plan&von-blickpunkt=1`,
	)
	await page.getByRole('button', { name: /^Verweise \(/ }).click()
	const list = page.getByRole('region', { name: 'Verwandte Schaubilder' })
	await list.getByRole('link', { name: 'Der Hammer im Plan' }).click()
	await expect(page).toHaveURL(`${HAUS_SCHAUBILDER}/der-hammer-im-plan#blickpunkt-1`)
	await expect(blickpunkt(page)).toHaveText('Der Stiel')
})

test('an origin without a tab has a way back of its own', async ({ page }) => {
	const back = page.getByRole('link', { name: /^Zurück zu Blickpunkt/ })
	const bank = `${SCHAUBILDER}/abbildung-1-die-bank-im-park`
	await open(page, `${NACHT}?von=abbildung-1-die-bank-im-park&von-blickpunkt=2`)
	await expect(back).toHaveText(/^Zurück zu Blickpunkt 2 in „.*Die Bank im Park“$/)
	await back.click()
	await expect(page).toHaveURL(`${bank}#blickpunkt-2`)
	await expect(blickpunkt(page)).toHaveText('Der Brunnen')

	// The tab leads back to this one, and that Blickpunkt is not there.
	for (const origin of [
		'der-platz-am-abend&von-blickpunkt=1',
		'abbildung-1-die-bank-im-park&von-blickpunkt=99',
	]) {
		await open(page, `${NACHT}?von=${origin}`)
		await expect(back).toHaveCount(0)
	}
})

test('a step on the next Schaubild keeps the origin in the address', async ({ page }) => {
	const origin = '?von=abbildung-1-der-gro-e-plan&von-blickpunkt=2'
	await open(page, `${HAUS_SCHAUBILDER}/der-hammer-im-plan${origin}`)
	await page.keyboard.press('ArrowRight')
	await expect(page).toHaveURL(`${HAUS_SCHAUBILDER}/der-hammer-im-plan${origin}#blickpunkt-1`)
	await expect(tabs(page).nth(0)).toHaveAttribute(
		'href',
		`${HAUS_SCHAUBILDER}/abbildung-1-der-gro-e-plan?von=der-hammer-im-plan&von-blickpunkt=1#blickpunkt-2`,
	)
})

test('between two Schaubilder with a Lesegang only the Blickpunkte seen count as visited', async ({
	page,
}) => {
	const visited = page.locator('[data-slot="blickpunkt-leiste"] [data-visited]')
	await open(page, `${PLATZ}#blickpunkt-2`)
	await tabs(page).nth(1).click()
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Die Bank bei Nacht')
	await page.keyboard.press('ArrowRight')
	await expect(blickpunkt(page)).toHaveText('Die leere Bank')
	await tabs(page).nth(0).click()
	await expect(page).toHaveURL(`${PLATZ}?von=die-bank-bei-nacht&von-blickpunkt=1#blickpunkt-2`)
	await expect(blickpunkt(page)).toHaveText('Der Kiosk')
	await expect(visited).toHaveText(['2'])
})

test('without a Blickpunkt in view the links stay plain', async ({ page }) => {
	await open(page, PLATZ)
	await expect(tabs(page).nth(1)).toHaveAttribute('href', NACHT)
	await expect(tag(page)).toHaveAttribute('href', NACHT)
})

for (const colorScheme of ['light', 'dark'] as const) {
	for (const width of [390, 1440]) {
		test(`axe finds no violations in "Frei" and after the way back, ${colorScheme}, ${width}px`, async ({
			page,
		}) => {
			await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
			await page.setViewportSize({ width, height: 900 })
			await open(page, `${PLATZ}#blickpunkt-2`)
			await way(page, 'Frei').click()
			await expect(card(page)).toBeHidden()
			expect(await runAxe(page, 'html'), 'in "Frei"').toEqual([])
			await way(page, 'Lesegang').click()
			await expect(card(page)).toBeVisible()
			expect(await runAxe(page, 'html'), 'back in the Lesegang').toEqual([])
		})
	}
}
