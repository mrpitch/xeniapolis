import { evaluateSync } from '@mdx-js/mdx'
import { Fragment, jsx, jsxs } from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'

import { bodyImageComponents, useMDXComponents } from '@/mdx-components'

// A Teil's body as the page renders it: compiled MDX with the registered
// components and the images of the document `werk/teil`.
function renderBody(body: string): string {
	const { default: Content } = evaluateSync(body, { Fragment, jsx, jsxs, useMDXComponents })
	return renderToStaticMarkup(<Content components={bodyImageComponents('werk/teil')} />)
}

// The text of rendered HTML, one space between elements.
function visibleText(html: string): string {
	return html
		.replace(/<[^>]*>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim()
}

export { renderBody, visibleText }
