import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Vermerk } from './vermerk'

describe('Vermerk', () => {
	it('names what it is about and says it in a sentence', () => {
		const html = renderToStaticMarkup(<Vermerk kennzeichnung="Lücke">Hier fehlt Text.</Vermerk>)

		expect(html).toMatch(/>Lücke<\/span>/)
		expect(html).toMatch(/>Hier fehlt Text\.<\/span>/)
	})
})
