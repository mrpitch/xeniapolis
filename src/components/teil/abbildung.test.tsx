import { describe, expect, it } from 'vitest'

import { renderBody, visibleText } from '@/components/teil/__fixtures__/render-body'

describe('Abbildung', () => {
	it('shows the picture of the document with its caption', () => {
		const html = renderBody(
			'<Abbildung unterschrift="Abbildung 5-21 Kollegium">\n![Ein Netz](./netz.png)\n</Abbildung>\n',
		)

		expect(html).toContain('src="/content/werk/teil/netz.png"')
		expect(html).toContain('alt="Ein Netz"')
		expect(html).toMatch(/<figcaption[^>]*>Abbildung 5-21 Kollegium<\/figcaption>/)
	})

	it('has no caption without one', () => {
		expect(renderBody('<Abbildung>\n![Ein Netz](./netz.png)\n</Abbildung>\n')).not.toContain(
			'figcaption',
		)
	})

	it('says so when the picture is missing, and keeps the caption', () => {
		const html = renderBody('<Abbildung unterschrift="Abbildung 3-1" />\n')

		expect(visibleText(html)).toBe('Lücke Die Abbildung fehlt in der Vorlage. Abbildung 3-1')
	})
})
