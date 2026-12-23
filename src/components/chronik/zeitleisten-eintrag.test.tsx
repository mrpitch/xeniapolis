import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ChronikZeitleistenEintrag } from './zeitleisten-eintrag'

describe('ChronikZeitleistenEintrag', () => {
	it('shows the year, the type Badge, meta, title, text and the button (Figma 36611:8446)', () => {
		const html = renderToStaticMarkup(
			<ChronikZeitleistenEintrag
				jahr={1995}
				typ="Ausstellung"
				meta="März 1995 · Hannover"
				title="CeBIT ’95 und Industriemesse"
				text="Mit der Beteiligung gelang der Durchbruch für das Konzept."
				action={{ label: 'Zur Ausstellung', href: '/test-ausstellung' }}
			/>,
		)

		expect(html).toContain('data-slot="chronik-zeitleisten-eintrag"')
		expect(html).toContain('>1995<')
		expect(html).toContain('data-variant="outline"')
		expect(html).toContain('Ausstellung')
		expect(html).toContain('März 1995 · Hannover')
		expect(html).toContain('CeBIT ’95 und Industriemesse')
		expect(html).toContain('Mit der Beteiligung gelang der Durchbruch für das Konzept.')
		expect(html).toContain('href="/test-ausstellung"')
		expect(html).toContain('Zur Ausstellung')
	})

	it('leaves the button out when the item sets none, such as a Projekt-Eintrag', () => {
		const html = renderToStaticMarkup(
			<ChronikZeitleistenEintrag
				jahr={1991}
				typ="Projekt"
				meta="1991"
				title="Der Grundstein"
				text="Der Grundstein zur Idee wurde 1991 gelegt."
			/>,
		)

		expect(html).not.toContain('<a')
	})

	it('leaves the year label out for a repeat year, keeping the Desktop column reserved', () => {
		const html = renderToStaticMarkup(
			<ChronikZeitleistenEintrag
				typ="Presse"
				meta="Spiegel-Meta."
				title="Die Story im Spiegel"
				text="Mehr und mehr Interessenten besuchten das Atelier."
			/>,
		)

		expect(html).not.toContain('>1995<')
		expect(html).not.toContain('>1991<')
	})

	it('draws the connecting line below the dot, except on the last entry (user story 33)', () => {
		const html = renderToStaticMarkup(
			<ChronikZeitleistenEintrag
				jahr={1997}
				typ="Ausstellung"
				meta="Juni 1997"
				title="Titel"
				text="Text."
			/>,
		)
		const htmlLast = renderToStaticMarkup(
			<ChronikZeitleistenEintrag
				jahr={1997}
				typ="Ausstellung"
				meta="Juni 1997"
				title="Titel"
				text="Text."
				isLast
			/>,
		)

		expect(html).toContain('bg-border')
		expect(htmlLast).not.toContain('bg-border')
	})

	it('sets an entry of the Werkgeschichte in interface type, without a Badge unless it has one', () => {
		const entry = { meta: 'Meta', title: 'Titel', text: 'Text.' }
		const html = renderToStaticMarkup(
			<ChronikZeitleistenEintrag variant="werkgeschichte" {...entry}>
				<em>Darunter</em>
			</ChronikZeitleistenEintrag>,
		)

		expect(html).not.toContain('font-serif')
		expect(html).not.toContain('data-slot="badge"')
		expect(html).toContain('<em>Darunter</em>')
		expect(renderToStaticMarkup(<ChronikZeitleistenEintrag typ="Presse" {...entry} />)).toContain(
			'font-serif',
		)
	})
})
