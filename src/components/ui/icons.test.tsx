import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Icon, type IconType } from './icons'

const iconNames: IconType[] = [
	'arrowDown',
	'arrowExpand',
	'arrowLeft',
	'arrowRight',
	'arrowShrink',
	'check',
	'chevronRight',
	'computer',
	'github',
	'menu',
	'minusSign',
	'moon',
	'plusSign',
	'search',
	'sun',
	'x',
]

describe('Icon', () => {
	it.each(iconNames)('renders %s as an svg with the passed-through props', (iconName) => {
		const html = renderToStaticMarkup(
			<Icon iconName={iconName} className="size-4" aria-label="Test" data-icon="inline-end" />,
		)

		expect(html).toContain('<svg')
		expect(html).toContain('class="size-4"')
		expect(html).toContain('aria-label="Test"')
		expect(html).toContain('data-icon="inline-end"')
	})

	it('hides decorative icons from screen readers by default', () => {
		const html = renderToStaticMarkup(<Icon iconName="x" />)

		expect(html).toContain('aria-hidden="true"')
	})

	it('leaves aria-hidden off an icon with an accessible name', () => {
		const html = renderToStaticMarkup(<Icon iconName="x" aria-label="Schließen" />)

		expect(html).not.toContain('aria-hidden')
	})
})
