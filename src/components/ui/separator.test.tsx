import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Separator } from '@/components/ui/separator'

describe('Separator', () => {
	it('says its orientation', () => {
		expect(renderToStaticMarkup(<Separator orientation="vertical" />)).toContain(
			'role="separator" aria-orientation="vertical"',
		)
	})

	it('has no orientation as a mere line, where ARIA does not allow one', () => {
		const html = renderToStaticMarkup(<Separator role="presentation" />)

		expect(html).toContain('role="presentation"')
		expect(html).not.toContain('aria-orientation')
	})
})
