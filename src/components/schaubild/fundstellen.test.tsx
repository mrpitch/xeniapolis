import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'

import { Fundstellen } from './fundstellen'

function handleNothing() {}

it('names the Blickpunkte whose text has the label, and the one in view (issue #371)', () => {
	const html = renderToStaticMarkup(
		<Fundstellen
			beschriftung={{ key: 'beet', text: 'Beet', nodeIds: ['n1'], blickpunkte: [1, 3] }}
			titles={['Der Weg', 'Die Bank', 'Das Feld']}
			current={3}
			onBlickpunktSelect={handleNothing}
			onRelease={handleNothing}
		/>,
	)

	expect(html).toContain('„Beet“ kommt vor in:')
	expect(html).toContain('>Blickpunkt 1: Der Weg<')
	expect(html).not.toContain('Die Bank')
	expect(html).toMatch(/aria-current="step"[^>]*>Blickpunkt 3: Das Feld</)
	expect(html).toContain('>Auswahl aufheben<')
	// The line scrolls and would cut off a ring outside the button.
	expect(html).toMatch(/<li[^>]*><button[^>]*focus-visible:ring-inset/)
})
