import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { evaluateSync } from '@mdx-js/mdx'
import { Fragment, jsx, jsxs } from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ViertelTeaserCard } from '@/components/viertel/viertel-teaser-card'
import { buildContentGraph } from '@/lib/content'

import { bodyImageComponents, headingAnchorComponents, useMDXComponents } from './mdx-components'

const fixturesDir = path.join(
	path.dirname(fileURLToPath(import.meta.url)),
	'lib/content/__fixtures__',
)

// Compiles an MDX body through @mdx-js/mdx the way Next's own MDX pipeline
// would (issue #35), rather than rendering ViertelTeaser directly from React —
// this is what proves a body actually resolves components through the map, not
// just that the component itself works in isolation.
// The first render of the real ViertelTeaser builds the graph of the whole real content,
// which grows with it and can pass Vitest's 5 s on a busy machine.
describe('useMDXComponents', { timeout: 30_000 }, () => {
	it('is the map a compiled MDX body resolves ViertelTeaser through, with data from the content graph', () => {
		const body = 'Text.\n\n<ViertelTeaser id="wissensstadt/stadt/annaeherung" />\n'

		const { default: Content } = evaluateSync(body, { Fragment, jsx, jsxs, useMDXComponents })
		const html = renderToStaticMarkup(<Content />)

		expect(html).toContain('Annäherung')
		expect(html).toContain('href="/wissensstadt/stadt/annaeherung"')
	})

	it('is the map a compiled MDX body resolves Lead through (issue #138)', () => {
		const body = '<Lead>Lead-Text.</Lead>\n\nText.\n'

		const { default: Content } = evaluateSync(body, { Fragment, jsx, jsxs, useMDXComponents })
		const html = renderToStaticMarkup(<Content />)

		expect(html).toContain('data-slot="lead"')
		expect(html).toContain('Lead-Text.')
	})

	it('renders a fixture MDX body with the Viertel teaser resolved from the fixture graph', () => {
		const graph = buildContentGraph(path.join(fixturesDir, 'body-valid'))
		const start = graph.getSeite('wissensstadt')
		if (!start) throw new Error('fixture is missing the front page')

		// ViertelTeaser itself reads the real content directory, so the fixture
		// body gets a map whose teaser resolves against the fixture graph and
		// renders the same card.
		const components = {
			ViertelTeaser({ id }: { id: string }) {
				const viertel = graph.getViertel(id)
				if (!viertel) throw new Error(`fixture is missing Viertel ${id}`)
				return <ViertelTeaserCard viertel={viertel} />
			},
		}
		const { default: Content } = evaluateSync(start.body, {
			Fragment,
			jsx,
			jsxs,
			useMDXComponents: () => components,
		})
		const html = renderToStaticMarkup(<Content />)

		expect(html).toContain('data-slot="viertel-teaser-card"')
		expect(html).toContain('Platzhalter-Leitsatz.')
		expect(html).toContain('href="/wissensstadt/stadt/erste-viertel"')
	})
})

describe('bodyImageComponents', () => {
	function render(body: string, documentId: string) {
		const { default: Content } = evaluateSync(body, { Fragment, jsx, jsxs, useMDXComponents })
		return renderToStaticMarkup(<Content components={bodyImageComponents(documentId)} />)
	}

	it('resolves a relative image path against the document folder, under /content/', () => {
		const html = render('![Alt](./bild.svg)\n', 'wissensstadt/stadt/annaeherung')

		expect(html).toContain('src="/content/wissensstadt/stadt/annaeherung/bild.svg"')
		expect(html).toContain('alt="Alt"')
		expect(html).toContain('data-slot="body-image"')
	})

	it('resolves a root document image to /content/<file>', () => {
		expect(render('![Start](./startbild.svg)\n', '')).toContain('src="/content/startbild.svg"')
	})

	it('passes an absolute src through unchanged', () => {
		const html = render('![Extern](https://example.com/x.png)\n', 'wissensstadt/stadt/annaeherung')

		expect(html).toContain('src="https://example.com/x.png"')
	})
})

describe('headingAnchorComponents', () => {
	function render(body: string, entries: Parameters<typeof headingAnchorComponents>[0]) {
		const { default: Content } = evaluateSync(body, { Fragment, jsx, jsxs, useMDXComponents })
		return renderToStaticMarkup(<Content components={headingAnchorComponents(entries)} />)
	}

	it('gives every H2 and H3 the anchor of its entry, two equal headings included', () => {
		const html = render('## Anfang\n\n### Ein *Schritt*\n\n## Anfang\n', {
			h2: [
				{ id: 'anfang', title: 'Anfang' },
				{ id: 'anfang-2', title: 'Anfang' },
			],
			h3: [{ id: 'ein-schritt', title: 'Ein Schritt' }],
		})

		expect(html).toContain('<h2 id="anfang">Anfang</h2>')
		expect(html).toContain('<h3 id="ein-schritt">Ein <em>Schritt</em></h3>')
		expect(html).toContain('<h2 id="anfang-2">Anfang</h2>')
	})

	it('leaves a level alone that has no entries to give', () => {
		expect(render('### Klein\n', { h2: [] })).toContain('<h3>Klein</h3>')
	})

	it('fails for a heading that has no entry', () => {
		expect(() => render('## Anfang\n', { h2: [] })).toThrow(/table of contents/)
	})
})
