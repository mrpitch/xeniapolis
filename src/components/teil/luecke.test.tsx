import { evaluateSync } from '@mdx-js/mdx'
import { Fragment, jsx, jsxs } from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { useMDXComponents } from '@/mdx-components'

describe('Luecke', () => {
	it('marks a gap in a body, inside a sentence and on a line of its own', () => {
		const body = 'Der Satz <Luecke /> bricht ab.\n\n<Luecke />\n'
		const { default: Content } = evaluateSync(body, { Fragment, jsx, jsxs, useMDXComponents })
		const html = renderToStaticMarkup(<Content />)

		expect(html.match(/\[Lücke im Manuskript\]/g)).toHaveLength(2)
	})
})
