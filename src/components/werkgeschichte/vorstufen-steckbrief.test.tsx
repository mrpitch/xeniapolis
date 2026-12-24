import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { VorstufenSteckbrief } from './vorstufen-steckbrief'

const gliederung = [
	{ titel: 'Prolog', unterpunkte: [] },
	{ titel: 'Kapitel', unterpunkte: ['Annäherung', 'Annäherung'] },
]

function render(defaultOpen?: boolean) {
	return renderToStaticMarkup(
		<VorstufenSteckbrief gliederung={gliederung} describedBy="titel" defaultOpen={defaultOpen} />,
	)
}

describe('VorstufenSteckbrief', () => {
	it('starts with the note, the outline hidden behind its switch', () => {
		const html = render()
		const listId = /aria-controls="([^"]+)"/.exec(html)?.[1]

		expect(html).toContain('Der Text dieser Fassung ist nicht veröffentlicht.')
		expect(html).toContain('aria-expanded="false"')
		expect(html).toContain('Gliederung zeigen')
		expect(html).toContain(`<ul id="${listId}" class="space-y-3 hidden noscript:block"`)
	})

	it('shows chapters and their parts when open, a repeated title included', () => {
		const html = render(true)

		expect(html).not.toContain('space-y-3 hidden')
		expect(html).toContain('aria-expanded="true"')
		expect(html).toContain('Gliederung ausblenden')
		expect(html).toContain('>Prolog</p>')
		expect(html.match(/<li>Annäherung<\/li>/g)).toHaveLength(2)
	})
})
