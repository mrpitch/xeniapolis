import { evaluateSync } from '@mdx-js/mdx'
import { Fragment, jsx, jsxs } from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'

import { bodyImageComponents, useMDXComponents } from '@/mdx-components'

// A Teil's body as the elements the page gets: compiled MDX with the registered
// components and the images of the document `werk/teil`.
function evaluateBody(body: string) {
	const { default: Content } = evaluateSync(body, { Fragment, jsx, jsxs, useMDXComponents })
	return Content({ components: bodyImageComponents('werk/teil') })
}

// The same body as HTML.
function renderBody(body: string): string {
	return renderToStaticMarkup(evaluateBody(body))
}

// The text of rendered HTML, one space between elements.
function visibleText(html: string): string {
	return html
		.replace(/<[^>]*>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim()
}

export { evaluateBody, renderBody, visibleText }
