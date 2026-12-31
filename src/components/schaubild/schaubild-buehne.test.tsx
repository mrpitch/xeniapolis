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
	})
})
