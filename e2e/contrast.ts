import type { Page } from 'playwright/test'

type Srgb = readonly [number, number, number]

// Red, green and blue of a CSS colour. The tokens compute to `lab()` or `oklch()`, not `rgb()`, so a
// canvas lets the browser itself turn any notation into sRGB.
export async function toSrgb(page: Page, colour: string): Promise<Srgb> {
	const [red, green, blue] = await page.evaluate((css) => {
		const context = document.createElement('canvas').getContext('2d')
		if (!context) throw new Error('no canvas')
		context.fillStyle = css
		context.fillRect(0, 0, 1, 1)
		return [...context.getImageData(0, 0, 1, 1).data]
	}, colour)
	return [red, green, blue]
}

function relativeLuminance(colour: Srgb): number {
	const [red, green, blue] = colour.map((byte) => {
		const value = byte / 255
		return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
	})
	return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

// The contrast ratio of WCAG 2.x, from 1 to 21.
export function contrastRatio(one: Srgb, other: Srgb): number {
	const [lighter, darker] = [relativeLuminance(one), relativeLuminance(other)].sort((a, b) => b - a)
	return (lighter + 0.05) / (darker + 0.05)
}
