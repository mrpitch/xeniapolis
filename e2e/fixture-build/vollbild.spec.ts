import { expect, type Page, test } from 'playwright/test'

import { runAxe } from '../run-axe'

// A picture of the manuscript at full screen. The picture of the plan is 1600 × 600px.
const ADDRESS = '/atelier-fuer-innovationen/haus-am-hang/werkzeug'

const opener = (page: Page) =>
	page.getByRole('button', { name: 'Vergrößern: Abbildung 1 Der große Plan' })
const vollbild = (page: Page) => page.getByRole('dialog', { name: 'Abbildung 1 Der große Plan' })
const zoomstufe = (page: Page) => page.locator('[data-slot="zoomstufe"]')

async function pictureBox(page: Page) {
	const box = await vollbild(page).getByRole('img').boundingBox()
	if (!box) throw new Error('the picture has no box')
	return box
}

async function openByKeyboard(page: Page) {
	await page.goto(ADDRESS)
	await opener(page).focus()
	// Before the page has run its script, the button does nothing.
	await expect(async () => {
		await page.keyboard.press('Enter')
		await expect(vollbild(page)).toBeVisible({ timeout: 500 })
	}).toPass()
	// It shows once it is measured; the keys do nothing before.
	await expect(vollbild(page).getByRole('img')).toBeVisible()
	await expect(zoomstufe(page)).toHaveText('Eingepasst')
	await expect(page.getByRole('button', { name: 'Vergrößern', exact: true })).toBeFocused()
}

test('opens, zooms, moves and closes by the keyboard alone', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await openByKeyboard(page)
	expect((await pictureBox(page)).width).toBe(1392)

	await page.keyboard.press('+')
	await expect(zoomstufe(page)).toHaveText('150\u00a0%')
	await page.keyboard.press('+')
	await expect(zoomstufe(page)).toHaveText('200\u00a0%')

	const middle = await pictureBox(page)
	expect(middle.width).toBe(3200)
	await page.keyboard.press('ArrowRight')
	await expect.poll(async () => (await pictureBox(page)).x).toBe(middle.x - 80)
	await page.keyboard.press('ArrowLeft')
	await page.keyboard.press('ArrowDown')
	await expect.poll(async () => (await pictureBox(page)).y).toBe(middle.y - 80)
	await page.keyboard.press('ArrowUp')
	await expect.poll(async () => await pictureBox(page)).toEqual(middle)

	for (let step = 0; step < 3; step++) await page.keyboard.press('-')
	await expect(zoomstufe(page)).toHaveText('Eingepasst')

	await page.keyboard.press('Escape')
	await expect(vollbild(page)).toBeHidden()
	await expect(opener(page)).toBeFocused()
})

test('keeps the keys working after a button reached the end of its range', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await openByKeyboard(page)
	for (let step = 0; step < 4; step++) await page.keyboard.press('Enter')
	await expect(zoomstufe(page)).toHaveText('400\u00a0%')
	await expect(page.getByRole('button', { name: 'Vergrößern', exact: true })).toBeDisabled()

	await page.keyboard.press('-')
	await expect(zoomstufe(page)).toHaveText('300\u00a0%')
	await page.keyboard.press('Tab')
	await page.keyboard.press('Enter')
	await expect(opener(page)).toBeFocused()
})

test('moves with the mouse, no further than the edge of the picture', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await openByKeyboard(page)
	await page.getByRole('button', { name: 'Vergrößern', exact: true }).click()
	await expect(zoomstufe(page)).toHaveText('150\u00a0%')

	await page.mouse.move(400, 400)
	await page.mouse.down()
	await page.mouse.move(1400, 420, { steps: 4 })
	await page.mouse.up()
	expect((await pictureBox(page)).x).toBe(0)

	// The keys go on where the mouse stopped.
	await page.keyboard.press('ArrowRight')
	await expect.poll(async () => (await pictureBox(page)).x).toBe(-80)
})

test('zooms at the pointer with a pinch on a touchpad', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await openByKeyboard(page)
	await page.mouse.move(24, 450)
	// The browser reports the pinch as a wheel with Ctrl.
	await page.keyboard.down('Control')
	await page.mouse.wheel(0, -50)
	await page.keyboard.up('Control')
	await expect(zoomstufe(page)).toHaveText('143\u00a0%')
	expect((await pictureBox(page)).x).toBeCloseTo(0)
})

test('fits the picture again when the window changes', async ({ page }) => {
	await page.setViewportSize({ width: 768, height: 1024 })
	await openByKeyboard(page)
	await page.setViewportSize({ width: 390, height: 844 })
	await expect.poll(async () => (await pictureBox(page)).width).toBeCloseTo(350)
	await expect(zoomstufe(page)).toHaveText('Eingepasst')

	// An enlarged picture that the larger window shows whole is no longer enlarged.
	await page.keyboard.press('+')
	await expect(zoomstufe(page)).toHaveText('50\u00a0%')
	await page.setViewportSize({ width: 1440, height: 900 })
	await expect(zoomstufe(page)).toHaveText('Eingepasst')
	expect((await pictureBox(page)).width).toBe(1392)
})

test('keeps the picture in a very low window', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 180 })
	await openByKeyboard(page)
	expect((await pictureBox(page)).height).toBeGreaterThan(90)
	await page.keyboard.press('+')
	await expect(zoomstufe(page)).toHaveText('25\u00a0%')
})

test.describe('by touch', () => {
	test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

	test('pinches and drags, with buttons of 44px', async ({ page }) => {
		await page.goto(ADDRESS)
		expect((await opener(page).boundingBox())?.height).toBe(44)
		await expect(async () => {
			await opener(page).tap()
			await expect(vollbild(page)).toBeVisible({ timeout: 500 })
		}).toPass()
		await expect(vollbild(page).getByRole('img')).toBeVisible()
		await expect(zoomstufe(page)).toHaveText('Eingepasst')
		expect((await pictureBox(page)).width).toBeCloseTo(350)
		for (const button of await vollbild(page).getByRole('button').all()) {
			expect(await button.boundingBox()).toMatchObject({ width: 44, height: 44 })
		}

		const session = await page.context().newCDPSession(page)
		const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: [number, number][]) =>
			session.send('Input.dispatchTouchEvent', {
				type,
				touchPoints: points.map(([x, y], id) => ({ x, y, id })),
			})
		await touch('touchStart', [
			[170, 420],
			[220, 420],
		])
		await touch('touchMove', [
			[145, 420],
			[245, 420],
		])
		await touch('touchMove', [
			[95, 420],
			[295, 420],
		])
		await touch('touchEnd', [])
		await expect.poll(async () => Math.round((await pictureBox(page)).width)).toBe(1400)
		await expect(zoomstufe(page)).toHaveText('88\u00a0%')

		const before = await pictureBox(page)
		// In steps and with a rest before it lifts, like a finger that stops: after a fling,
		// Chromium gives the next tap no click.
		await touch('touchStart', [[300, 400]])
		for (let x = 290; x >= 200; x -= 10) await touch('touchMove', [[x, 400]])
		await page.waitForTimeout(100)
		await touch('touchEnd', [])
		await expect.poll(async () => (await pictureBox(page)).x).toBeCloseTo(before.x - 100)
		expect(await page.evaluate(() => window.visualViewport?.scale)).toBe(1)

		await page.getByRole('button', { name: 'Vollbild schließen' }).tap()
		await expect(vollbild(page)).toBeHidden()
	})
})

test('describes the picture and shows its caption below it', async ({ page }) => {
	await openByKeyboard(page)
	await expect(vollbild(page)).toHaveAccessibleDescription('Testbild des Plans')
	const caption = await vollbild(page).getByText('Abbildung 1 Der große Plan').boundingBox()
	const area = await page.locator('[data-slot="vollbild"] [data-slot="bild-flaeche"]').boundingBox()
	expect(caption?.y).toBeGreaterThan((area?.y ?? 0) + (area?.height ?? 0))
	expect(await runAxe(page)).toEqual([])
})

test('opens a picture without a caption, no larger than it is', async ({ page }) => {
	await page.goto(ADDRESS)
	const raster = page.locator('[data-slot="bildraster"]')
	const open = raster.getByRole('button', { name: 'Vergrößern', exact: true }).last()
	const dialog = page.getByRole('dialog', { name: 'Abbildung im Vollbild' })
	await expect(async () => {
		await open.click()
		await expect(dialog).toBeVisible({ timeout: 500 })
	}).toPass()
	await expect.poll(async () => (await dialog.getByRole('img').boundingBox())?.width).toBe(200)
	await page.keyboard.press('Escape')
	await expect(open).toBeFocused()
})

test('follows dark mode, and fades in only when motion is welcome', async ({ page }) => {
	const styles = () =>
		vollbild(page).evaluate((element) => {
			const { backgroundColor, transitionDuration } = getComputedStyle(element)
			return { backgroundColor, transitionDuration }
		})

	await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' })
	await openByKeyboard(page)
	const light = await styles()
	expect(light.transitionDuration).toBe('0.15s')

	await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
	await openByKeyboard(page)
	const dark = await styles()
	expect(dark.transitionDuration).toBe('0s')
	expect(dark.backgroundColor).not.toBe(light.backgroundColor)
	expect(await runAxe(page)).toEqual([])
})
