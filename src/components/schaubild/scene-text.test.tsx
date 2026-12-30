import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { SceneText as SceneTextData } from '@/lib/content'

import { SceneText } from './scene-text'

const RUN = { text: 'GB', size: 18, bold: false, italic: false, color: '#000000' }

function draw(text: Partial<SceneTextData>, run: Partial<typeof RUN> & { font?: string } = {}) {
	return renderToStaticMarkup(
		<svg>
			<SceneText
				width={100}
				height={50}
				text={{
					anchor: 'middle',
					nowrap: false,
					insets: [1, 2, 3, 4],
					paragraphs: [{ align: 'center', runs: [{ ...RUN, ...run }] }],
					...text,
				}}
			/>
		</svg>,
	)
}

describe('SceneText', () => {
	it("sets the words in the author's type, a point as 4/3 of a pixel", () => {
		const html = draw({}, { text: 'Suche', size: 12, bold: true, color: '#ff0000', font: 'Tahoma' })

		expect(html).toMatch(
			/font-size:16px;color:#ff0000;font-weight:700;font-family:&quot;Tahoma&quot;/,
		)
		expect(html).toContain('>Suche</span>')
	})

	it('can be found by its slot', () => {
		expect(draw({})).toContain('<foreignObject data-slot="scene-text"')
	})

	it('stands where its anchor and its insets put it', () => {
		const html = draw({ anchor: 'bottom' })

		expect(html).toContain('justify-content:flex-end')
		// The scene gives left, top, right, bottom.
		expect(html).toContain('padding:2px 3px 4px 1px')
	})

	it('centres an unbroken line on the form, also one that is longer', () => {
		expect(draw({ nowrap: true })).toContain('align-self:center')
		expect(draw({})).not.toContain('align-self')
	})
})
