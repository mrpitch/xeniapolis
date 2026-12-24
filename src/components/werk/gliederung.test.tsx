import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { OutlineEintrag } from '@/lib/content'

import { Gliederung } from './gliederung'

const outline = [
	{ id: 'anfang', title: 'Anfang', level: 2, hasGap: false },
	{ id: 'schritt', title: 'Schritt', level: 3, hasGap: true },
	{ id: 'ende', title: 'Ende', level: 2, hasGap: false },
] as const

function render(entries: readonly OutlineEintrag[], defaultOpen?: boolean) {
	return renderToStaticMarkup(
		<Gliederung
			teilUrl="/werk/teil"
			outline={entries}
			describedBy="titel"
			defaultOpen={defaultOpen}
		/>,
	)
}

// The entries as they read, mark included.
function entryTexts(html: string) {
	return [...html.matchAll(/<a [^>]*>(.*?)<\/a>/g)].map(([, inner]) =>
		inner
			.replace(/<[^>]+>/g, ' ')
			.replace(/\s+/g, ' ')
			.trim(),
	)
}

describe('Gliederung', () => {
	it('links every chapter and subchapter to its anchor', () => {
		const hrefs = [...render(outline).matchAll(/href="([^"]+)"/g)].map(([, href]) => href)

		expect(hrefs).toEqual(['/werk/teil#anfang', '/werk/teil#schritt', '/werk/teil#ende'])
	})

	it('hides the subchapters behind the switch, and marks their gap at the chapter', () => {
		const html = render(outline)

		expect(html).toContain('<ul class="hidden noscript:block">')
		expect(html).toContain('aria-expanded="false"')
		expect(html).toContain('Unterpunkte zeigen')
		expect(entryTexts(html)).toEqual(['Anfang Lücke', 'Schritt Lücke', 'Ende'])
	})

	it('shows the subchapters when open, with the gap marked where it is', () => {
		const html = render(outline, true)

		expect(html).not.toContain('<ul class="hidden')
		expect(html).toContain('aria-expanded="true"')
		expect(html).toContain('Unterpunkte ausblenden')
		expect(entryTexts(html)).toEqual(['Anfang', 'Schritt Lücke', 'Ende'])
	})

	it('says which chapter has only a number', () => {
		const html = render([{ ...outline[0], title: '4.1' }])

		expect(entryTexts(html)).toEqual(['4.1 Ohne Titel'])
	})

	it('has no switch without a subchapter', () => {
		expect(render([outline[0], outline[2]])).not.toContain('<button')
	})

	it('keeps an H3 before the first chapter visible', () => {
		const html = render([outline[1], outline[0]])

		expect(entryTexts(html)).toEqual(['Schritt Lücke', 'Anfang'])
		expect(html).not.toContain('<ul class="hidden')
	})
})
