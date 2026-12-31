import { expect, type Page, test } from 'playwright/test'

import { runAxe } from '../run-axe'

// The words of the Lesekarte and the labels in the picture (issue #371). "Der Weg vor der Bank"
// names the circles 1 and 2 in brackets, "Das Beet", which it doesn't draw yet, and "Zukunft", which
// is on the stop list. "Wasser" stands in the sentences of the second Blickpunkt and in the
// Lesehilfe of the third.
const SCHAUBILD = '/atelier-fuer-innovationen/die-bank/schaubilder/abbildung-1-die-bank-im-park'
const HAMMER = '/atelier-fuer-innovationen/haus-am-hang/schaubilder/der-hammer-im-plan'

// The view is where it leads at once.
test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 1440, height: 900 } })

const stage = (page: Page) => page.locator('[data-slot="buehne"]')
const card = (page: Page) => page.locator('[data-slot="lesekarte"]')
const word = (page: Page, text: string) =>
	card(page).locator('[data-slot="wort"]').getByText(text, { exact: true })
const label = (page: Page, text: string) =>
	stage(page).getByRole('button', { name: `Beschriftung: ${text}`, exact: true })
const light = (page: Page) => stage(page).locator('[data-slot="beschriftung-licht"]')
const node = (page: Page, id: string) => stage(page).locator(`[role="img"] [data-node="${id}"]`)
const places = (page: Page) => card(page).locator('[data-slot="fundstellen"]')
const viewBox = (page: Page) => stage(page).getByRole('img').getAttribute('viewBox')

async function open(page: Page, hash = '', path = SCHAUBILD) {
	await page.goto(`${path}${hash}`)
	await expect(stage(page)).toHaveAttribute('tabindex', '0')
}

// The view leaves what the Blickpunkt frames for the whole sheet.
const fit = (page: Page) => page.getByRole('button', { name: 'Einpassen', exact: true }).click()

async function expectLit(page: Page, ids: string[]) {
	await expect
		.poll(() =>
			light(page).evaluateAll((items) => items.map((item) => item.getAttribute('data-lit'))),
		)
		.toEqual(ids)
}

// Whether a node is on the stage and under none of the cards.
function isFree(page: Page, id: string) {
	return page.evaluate((nodeId) => {
		function boxOf(selector: string) {
			const box = document.querySelector(selector)?.getBoundingClientRect()
			if (!box) throw new Error(`no ${selector}`)
			return box
		}
		const form = boxOf(`[data-slot="buehne"] [role="img"] [data-node="${nodeId}"] path`)
		const area = boxOf('[data-slot="buehne"]')
		const cards = [
			'[data-slot="lesekarte"]',
			'[data-slot="legende"] > div',
			'[data-slot="blatt-plan"] > div',
		]
		return (
			form.left >= area.left - 1 &&
			form.top >= area.top - 1 &&
			form.right <= area.right + 1 &&
			form.bottom <= area.bottom + 1 &&
			cards
				.map(boxOf)
				.every(
					({ left, top, right, bottom }) =>
						form.left >= right || form.right <= left || form.top >= bottom || form.bottom <= top,
				)
		)
	}, id)
}

test('the words that stand in the picture are marked, one on the stop list is not', async ({
	page,
}) => {
	await open(page, '#blickpunkt-1')
	await expect(card(page).locator('[data-slot="wort"]')).toHaveText(['1', '2', 'Das Beet'])
	await expect(card(page).getByText('die Zukunft')).toBeVisible()
	await expect(label(page, 'Zukunft')).toHaveCount(0)
})

test('a word lights its label under the pointer and with the focus', async ({ page }) => {
	await open(page, '#blickpunkt-1')
	await expect(node(page, 'beet')).toBeHidden()
	await word(page, 'Das Beet').hover()
	await expectLit(page, ['beet'])
	await expect(node(page, 'beet')).toBeVisible()
	await page.mouse.move(700, 10)
	await expectLit(page, [])
	await expect(node(page, 'beet')).toBeHidden()

	await word(page, 'Das Beet').focus()
	await expectLit(page, ['beet'])
	// The word goes with its text, and the light with it.
	await page.keyboard.press('ArrowRight')
	await expect(page).toHaveURL(/#blickpunkt-2$/)
	await expectLit(page, [])
})

test('the numbers in brackets light the numbered circles', async ({ page }) => {
	await open(page, '#blickpunkt-1')
	await word(page, '1').hover()
	await expectLit(page, ['eins'])
	await word(page, '2').hover()
	await expectLit(page, ['zwei'])
})

for (const [width, height] of [
	[1440, 900],
	[390, 844],
]) {
	test(`a chosen word moves the view to its label and stands in the address, ${width}px`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height })
		await open(page, '#blickpunkt-1')
		const before = await viewBox(page)
		await word(page, '2').click()
		await expect(page).toHaveURL(`${SCHAUBILD}#blickpunkt-1&beschriftung-2`)
		await expect(word(page, '2')).toHaveAttribute('aria-pressed', 'true')
		await expect.poll(() => viewBox(page)).not.toBe(before)
		await expect.poll(() => isFree(page, 'zwei')).toBe(true)
		await page.mouse.move(1, 1)
		await expectLit(page, ['zwei'])

		await word(page, '2').click()
		await expect(page).toHaveURL(`${SCHAUBILD}#blickpunkt-1`)
		await expect(places(page)).toHaveCount(0)
	})
}

test('a word chosen after another one takes the light from it at once', async ({ page }) => {
	await open(page, '#blickpunkt-1')
	await word(page, '2').click()
	await word(page, '1').hover()
	await expectLit(page, ['eins', 'zwei'])
	await word(page, '1').click()
	await expect(page).toHaveURL(`${SCHAUBILD}#blickpunkt-1&beschriftung-1`)
	// The pointer is still on the word.
	await expectLit(page, ['eins'])
})

test('a label under the pointer marks its word in the card', async ({ page }) => {
	await open(page, '#blickpunkt-3')
	await expect(word(page, 'Wasser')).not.toHaveAttribute('data-pointed')
	await fit(page)
	await label(page, 'Wasser').hover()
	await expect(word(page, 'Wasser')).toHaveAttribute('data-pointed', 'true')
	await expectLit(page, ['wasser'])
	await page.mouse.move(700, 10)
	await expect(word(page, 'Wasser')).not.toHaveAttribute('data-pointed')
})

// Zooms with the key until the button has left the stage; it is gone then, without a blur or a leave.
async function zoomPast(page: Page, button: ReturnType<typeof label>) {
	await expect(async () => {
		await page.keyboard.press('+')
		await expect(button).toHaveCount(0, { timeout: 100 })
	}).toPass()
}

test('a label that leaves the stage with the focus takes the mark from its word', async ({
	page,
}) => {
	await open(page, '#blickpunkt-3')
	await fit(page)
	await label(page, 'Wasser').focus()
	await expect(word(page, 'Wasser')).toHaveAttribute('data-pointed', 'true')
	await zoomPast(page, label(page, 'Wasser'))
	await expect(word(page, 'Wasser')).not.toHaveAttribute('data-pointed')
	await expectLit(page, [])
})

test('the stage keeps the keys when the button with the focus leaves it', async ({ page }) => {
	await open(page, '#blickpunkt-3')
	await fit(page)
	await label(page, 'Wasser').focus()
	await zoomPast(page, label(page, 'Wasser'))
	await expect(stage(page)).toBeFocused()

	await open(page, '#blickpunkt-1', HAMMER)
	await page.getByRole('button', { name: /^Verweise \(/ }).click()
	await fit(page)
	const verweis = stage(page).getByRole('button', { name: 'Verweis: Das Haus' })
	await verweis.focus()
	await zoomPast(page, verweis)
	await expect(stage(page)).toBeFocused()
})

test('an outlined Verweis that leaves the stage takes the mark from its word', async ({ page }) => {
	await open(page, '#blickpunkt-1', HAMMER)
	await page.getByRole('button', { name: /^Verweise \(/ }).click()
	await fit(page)
	const verweis = stage(page).getByRole('button', { name: 'Verweis: Das Haus' })
	await verweis.focus()
	await expect(word(page, 'Das Haus')).toHaveAttribute('data-pointed', 'true')
	await zoomPast(page, verweis)
	await expect(word(page, 'Das Haus')).not.toHaveAttribute('data-pointed')
})

test('a label chosen in the picture names its Blickpunkte and leads there', async ({ page }) => {
	await open(page)
	await label(page, 'Wasser').click()
	await expect(page).toHaveURL(`${SCHAUBILD}#beschriftung-wasser`)
	await expect(places(page)).toContainText('„Wasser“ kommt vor in:')
	await expect(places(page).getByRole('listitem')).toHaveText([
		'Blickpunkt 2: Der Brunnen',
		'Blickpunkt 3: Das Beet',
	])

	// Its sentences have the word, so they are open.
	await places(page).getByRole('button', { name: 'Blickpunkt 2: Der Brunnen' }).click()
	await expect(page).toHaveURL(`${SCHAUBILD}#blickpunkt-2`)
	await expect(word(page, 'Wasser')).toBeVisible()
	await expect(places(page)).toHaveCount(0)
	await expect(stage(page)).toBeFocused()
})

test('a folded card names the Blickpunkte too, and the choice can be released there', async ({
	page,
}) => {
	await open(page, '#blickpunkt-3')
	await card(page).getByRole('button', { name: 'Text der Lesekarte' }).click()
	await fit(page)
	await label(page, 'Wasser').click()
	await expect(places(page)).toBeVisible()
	await places(page).getByRole('button', { name: 'Auswahl aufheben' }).click()
	await expect(places(page)).toHaveCount(0)
	await expect(page).toHaveURL(`${SCHAUBILD}#blickpunkt-3`)
})

test('an address opens at its label', async ({ page }) => {
	await open(page, '#blickpunkt-3&beschriftung-wasser')
	await expect(card(page).getByRole('heading', { name: 'Das Beet' })).toBeVisible()
	await expect(word(page, 'Wasser')).toHaveAttribute('aria-pressed', 'true')
	await expectLit(page, ['wasser'])
	await expect.poll(() => isFree(page, 'wasser')).toBe(true)

	await page.goto('about:blank')
	await open(page, '#blickpunkt-3&beschriftung-garten')
	await expect(card(page).getByRole('heading', { name: 'Das Beet' })).toBeVisible()
	await expect(places(page)).toHaveCount(0)
})

test('a label chosen in the picture gives way to the one of a new address', async ({ page }) => {
	await open(page)
	await label(page, 'Wasser').click()
	await expect(places(page)).toContainText('„Wasser“')
	await page.evaluate(() => {
		window.location.hash = '#beschriftung-dasbeet'
	})
	await expect(places(page)).toContainText('„Das Beet“')
	await expect.poll(() => isFree(page, 'beet')).toBe(true)
})

test('an outlined Verweis marks its word in the card too', async ({ page }) => {
	await open(page, '#blickpunkt-1', HAMMER)
	await page.getByRole('button', { name: /^Verweise \(/ }).click()
	await fit(page)
	await stage(page).getByRole('button', { name: 'Verweis: Das Haus' }).focus()
	await expect(word(page, 'Das Haus')).toHaveAttribute('data-pointed', 'true')
})

test('beside the Verweise, a label still names its Blickpunkte in a narrow window', async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await open(page, '', HAMMER)
	const verweise = page.locator('[data-slot="verweis-karte"]')
	await page.getByRole('button', { name: /^Verweise \(/ }).click()
	await expect(verweise).toBeVisible()
	await expect(card(page)).toBeHidden()
	// The outline of a Verweis is the button on its label.
	await expect(label(page, 'Das Haus')).toHaveCount(0)

	await label(page, 'Der Stiel').click()
	await expect(places(page)).toBeVisible()
	await expect(verweise).toBeHidden()
	await fit(page)
	// The other one lies under the legend here.
	await stage(page)
		.getByRole('button', { name: /^Verweis: Am steilen Hang/ })
		.last()
		.click()
	await expect(verweise).toBeVisible()
	await expect(card(page)).toBeHidden()
	await expect(page).toHaveURL(`${HAMMER}#verweis-amsteilenhang`)
})

test('"Frei" releases a chosen label, and one chosen there leads back to the Lesekarte', async ({
	page,
}) => {
	const frei = page.getByRole('button', { name: 'Frei', exact: true })
	await open(page, '#blickpunkt-3&beschriftung-wasser')
	await expect(places(page)).toBeVisible()
	await frei.click()
	await expect(frei).toHaveAttribute('aria-pressed', 'true')
	await expect(card(page)).toBeHidden()
	await expect(page).toHaveURL(`${SCHAUBILD}#blickpunkt-3`)
	await expectLit(page, [])
	await expect(page.locator('[data-slot="zoomstufe"]')).toHaveText('Eingepasst')

	await label(page, 'Wasser').click()
	await expect(frei).toHaveAttribute('aria-pressed', 'false')
	await expect(page).toHaveURL(`${SCHAUBILD}#blickpunkt-3&beschriftung-wasser`)
	await expect(places(page)).toContainText('„Wasser“ kommt vor in:')
	await expect.poll(() => isFree(page, 'wasser')).toBe(true)
})

test('the link to the Werk grows with a long title of its section', async ({ page }) => {
	await open(page, '#blickpunkt-1')
	const link = card(page).locator('[data-slot="satz-link"]').last()
	await link.evaluate((item) => item.prepend('Ein langer Titel eines Abschnitts '.repeat(12)))
	for (const width of [390, 800, 1440]) {
		await page.setViewportSize({ width, height: 900 })
		await expect(link).toBeVisible()
		const isWhole = () => link.evaluate((item) => item.scrollHeight <= item.clientHeight)
		await expect.poll(isWhole, `${width}px`).toBe(true)
	}
})

test('a Blickpunkt that is not there leaves the address', async ({ page }) => {
	await open(page, '#blickpunkt-99')
	await expect(page).toHaveURL(SCHAUBILD)
	await page.goto('about:blank')
	await open(page, '#blickpunkt-99&beschriftung-wasser')
	await expect(page).toHaveURL(`${SCHAUBILD}#beschriftung-wasser`)
	await expect(places(page)).toBeVisible()
})

test('the word with the focus keeps its light when the pointer passes over another', async ({
	page,
}) => {
	await open(page, '#blickpunkt-1')
	await word(page, '2').focus()
	await expectLit(page, ['zwei'])
	await word(page, '1').hover()
	await expectLit(page, ['eins', 'zwei'])
	await word(page, '2').hover()
	await expectLit(page, ['zwei'])
	await page.mouse.move(700, 10)
	await expectLit(page, ['zwei'])
	await word(page, '2').blur()
	await expectLit(page, [])
})

test('a label whose word is folded away marks the button that unfolds it', async ({ page }) => {
	const saetze = card(page).getByRole('button', { name: 'Sätze des Werks' })
	await open(page, '#blickpunkt-2')
	await fit(page)
	await expect(saetze).not.toHaveAttribute('data-pointed')
	await label(page, 'Wasser').hover()
	await expect(saetze).toHaveAttribute('data-pointed', 'true')
	await saetze.click()
	await label(page, 'Wasser').hover()
	await expect(word(page, 'Wasser')).toHaveAttribute('data-pointed', 'true')
	await expect(saetze).not.toHaveAttribute('data-pointed')
})

for (const theme of ['light', 'dark'] as const) {
	test(`has no accessibility violations, ${theme}`, async ({ page }) => {
		await page.emulateMedia({ colorScheme: theme })
		await open(page, '#blickpunkt-1')
		expect(await runAxe(page, 'html')).toEqual([])
		await word(page, 'Das Beet').click()
		await expect(places(page)).toBeVisible()
		expect(await runAxe(page, 'html')).toEqual([])
	})
}
