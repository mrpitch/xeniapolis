import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { BildFlaeche } from './bild-flaeche'

function draw(isFitted: boolean, pictureStyle?: { width: number }) {
	const pictureZoom = {
		areaRef: { current: null },
		areaProps: {},
		isFitted,
		pictureStyle,
	} as unknown as React.ComponentProps<typeof BildFlaeche>['pictureZoom']
	return renderToStaticMarkup(
		<BildFlaeche pictureZoom={pictureZoom} pictureId="bild">
			<span>Bild</span>
		</BildFlaeche>,
	)
}

describe('BildFlaeche', () => {
	it('hides the picture until it is measured', () => {
		expect(draw(true)).toContain('invisible')
		expect(draw(true, { width: 40 })).toMatch(/<div id="bild" style="width:40px"/)
		expect(draw(true, { width: 40 })).not.toContain('invisible')
	})

	it('can be grabbed only once the picture is enlarged', () => {
		expect(draw(false, { width: 40 })).toContain('cursor-grab')
		expect(draw(true, { width: 40 })).not.toContain('cursor-grab')
	})
})
