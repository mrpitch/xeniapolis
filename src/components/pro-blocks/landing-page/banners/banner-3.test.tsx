import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Banner3 } from './banner-3'

function render() {
	return renderToStaticMarkup(
		<Banner3
			description="Lieber lesen statt laufen?"
			action={{ label: 'Zu den Dossiers', href: '/wissensstadt/bibliothek?typ=dossier' }}
		/>,
	)
}

describe('Banner3', () => {
	it('renders the description and the action as a link to its href', () => {
		const html = render()

		expect(html).toContain('data-slot="banner-3"')
		expect(html).toContain('Lieber lesen statt laufen?')
		expect(html).toContain('href="/wissensstadt/bibliothek?typ=dossier"')
		expect(html).toContain('Zu den Dossiers')
	})

	it('uses the Background token, not a border or a second button', () => {
		const html = render()

		expect(html).toMatch(/<div[^>]*class="[^"]*\bbg-background\b/)
		expect(html.match(/<a /g)).toHaveLength(1)
	})
})
