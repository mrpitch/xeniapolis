import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { sceneSchema } from '@/lib/content'

import { SchaubildBuehne } from './schaubild-buehne'

const scene = sceneSchema.parse({
	width: 1280,
	height: 720,
	background: '#000000',
	nodes: [
		{
			kind: 'shape',
			id: 'haus',
			shape: 'rect',
			x: 0,
			y: 0,
			width: 100,
			height: 50,
			text: {
				anchor: 'top',
				paragraphs: [{ align: 'left', runs: [{ text: 'Kleingedrucktes', size: 1 }] }],
			},
		},
	],
})

describe('SchaubildBuehne', () => {
	it('shows the whole sheet with every label until the script has measured it', () => {
		const html = renderToStaticMarkup(
			<SchaubildBuehne
				scene={scene}
				still={scene}
				imageBase="/content/plan"
				label="Ein Plan"
				kinds={['linie']}
			>
				<h1>Der Plan</h1>
			</SchaubildBuehne>,
		)

		expect(html).toContain('<h1>Der Plan</h1>')
		expect(html).toContain('role="img" aria-label="Ein Plan" viewBox="0 0 1280 720"')
		expect(html).toContain('Kleingedrucktes')
		expect(html).toMatch(/<button[^>]*aria-pressed="true"[^>]*>Kartei</)
		expect(html).toMatch(/<button[^>]*aria-pressed="false"[^>]*>Original</)
		expect(html).toMatch(/<output[^>]*>Eingepasst<\/output>/)
		expect(html).not.toMatch(/data-slot="buehne"[^>]*tabindex/)
		expect(html).not.toContain('>Verweise (')
	})

	it('starts in the Lesegang and has a switch to "Frei" only where there is one', () => {
		const blickpunkt = {
			title: 'Das Haus',
			lesehilfe: [{ text: 'Oben links steht das Haus.' }],
			saetze: [[{ text: 'Das Haus steht oben.' }]],
			stelle: { url: '/werk/teil#das-haus' },
		}
		const [led, plain] = [{ introduction: 'Lesen Sie.', blickpunkte: [blickpunkt] }, undefined].map(
			(lesegang) =>
				renderToStaticMarkup(
					<SchaubildBuehne
						scene={scene}
						still={scene}
						imageBase="/content/plan"
						label="Ein Plan"
						kinds={['linie']}
						lesegang={lesegang}
					>
						<h1>Der Plan</h1>
					</SchaubildBuehne>,
				),
		)

		expect(led).toMatch(/<button[^>]*aria-pressed="true"[^>]*>Lesegang</)
		expect(led).toMatch(/<button[^>]*aria-pressed="false"[^>]*>Frei</)
		expect(plain).not.toContain('data-slot="lesegang-switch"')
	})

	it('has a switch for the Verweise that starts off', () => {
		const verweis = { key: 'kleingedrucktes', text: 'Kleingedrucktes', nodeIds: ['haus'] }
		const html = renderToStaticMarkup(
			<SchaubildBuehne
				scene={scene}
				still={scene}
				imageBase="/content/plan"
				label="Ein Plan"
				kinds={['linie']}
				verwandte={['a', 'b'].map((title) => ({ url: `/${title}`, title, verweise: [verweis] }))}
			>
				<h1>Der Plan</h1>
			</SchaubildBuehne>,
		)

		expect(html).toMatch(/<button[^>]*aria-pressed="false"[^>]*>Verweise \(1\)</)
		expect(html).not.toContain('data-slot="verweis-karte"')
		expect(html).not.toContain('data-slot="verweis-marken"')
	})
})
