import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { FussnoteZurueck } from '@/components/teil/fussnote-zurueck'

describe('FussnoteZurueck', () => {
	it('links back to the number in the text and says which one', () => {
		const html = renderToStaticMarkup(<FussnoteZurueck nummer={5} />)

		expect(html).toContain('href="#fussnote_5_ziffer"')
		expect(html).toContain('aria-label="Zurück zum Text, Fußnote 5"')
		expect(html).toContain('Zurück zum Text</a>')
	})
})
