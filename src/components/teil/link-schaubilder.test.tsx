import type * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { evaluateBody } from '@/components/teil/__fixtures__/render-body'

import { linkSchaubilder } from './link-schaubilder'

function abbildung(unterschrift: string) {
	return `<Abbildung unterschrift="${unterschrift}">\n![Ein Netz](./netz.png)\n</Abbildung>\n`
}
const BODY = `<Abbildung unterschrift="Fehlt" />\n\n<Kasten>\n${abbildung('Eins')}</Kasten>\n\n${abbildung('Zwei')}`

// Base UI derives its IDs from the depth of the React tree.
function renderWithoutIds(body: React.ReactNode) {
	return renderToStaticMarkup(body).replaceAll(/ id="base-ui-[^"]*"/g, '')
}

describe('linkSchaubilder', () => {
	it('links the Abbildung at the position of the Schaubild, one in a box too', () => {
		const html = renderToStaticMarkup(
			linkSchaubilder(evaluateBody(BODY), [
				{ url: '/werk/schaubilder/eins', abbildung: { anchor: 'eins', position: 1 } },
			]),
		)

		expect([...html.matchAll(/<a [^>]*>/g)]).toHaveLength(1)
		expect(html).toMatch(/<figure[^>]*id="eins"[^>]*>(?:(?!<\/figure>).)*Schaubild öffnen: Eins/)
		expect(html).toContain('href="/werk/schaubilder/eins"')
	})

	it('changes nothing for a Schaubild without an Abbildung', () => {
		const body = evaluateBody(BODY)

		expect(renderWithoutIds(linkSchaubilder(body, [{ url: '/werk/schaubilder/innen' }]))).toBe(
			renderWithoutIds(body),
		)
	})
})
