import path from 'node:path'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

const graph = buildContentGraph(path.resolve('src/lib/content/__fixtures__/schaubild-valid'), {
	development: true,
})
const WERK = 'atelier-fuer-innovationen/ein-werk'
const TEIL = `${WERK}/ein-teil`

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => graph,
}))

const { SchaubildDetail } = await import('./schaubild-detail')

function renderPage(slug: string) {
	const schaubild = graph.getSchaubild(`${TEIL}/schaubilder/${slug}`)
	if (!schaubild) throw new Error(`no Schaubild ${slug}`)
	return renderToStaticMarkup(<SchaubildDetail schaubild={schaubild} />)
}

afterEach(() => {
	vi.unstubAllEnvs()
})

describe('SchaubildDetail', () => {
	it('leads back to the section of the Werk and shows the drawing with its description', () => {
		const html = renderPage('der-plan-2')

		expect(html).toMatch(
			new RegExp(`<a [^>]*href="/${TEIL}#der-plan">Zurück zum Abschnitt „Der Plan“</a>`),
		)
		expect(html).toMatch(/<h1[^>]*>Der Plan<\/h1>/)
		expect(html).toContain('role="img" aria-label="Zwei Felder und ein Pfeil dazwischen"')
		expect(html).toContain(`href="/content/${TEIL}/schaubilder/der-plan-2/bild.svg"`)
	})

	it('leads back to the Teil from an Abbildung before its first heading', () => {
		expect(renderPage('abbildung-1-vor-dem-anfang')).toMatch(
			new RegExp(`<a [^>]*href="/${TEIL}">Zurück zum Teil</a>`),
		)
	})

	it('leads from one without an Abbildung to the Schaubild it lies in, not to the Werk', () => {
		const html = renderPage('innen')

		expect(html).toMatch(
			new RegExp(
				`<a [^>]*href="/${WERK}/schaubilder/der-plan-2">Zurück zum Schaubild: Der Plan</a>`,
			),
		)
		expect(html).not.toContain(`href="/${TEIL}`)
	})

	it('has the line of its group, and none without a group', () => {
		expect(renderPage('der-plan-2')).toContain('data-slot="gruppen-leiste"')
		expect(renderPage('abbildung-1-vor-dem-anfang')).not.toContain('data-slot="gruppen-leiste"')
	})

	it('offers the image of the Abbildung beside a Draft, in the dev build only', () => {
		const label = 'Abbildung daneben zeigen'

		vi.stubEnv('NODE_ENV', 'development')
		expect(renderPage('abbildung-4-der-entwurf')).toContain(label)
		expect(renderPage('der-plan-2')).not.toContain(label)

		vi.stubEnv('NODE_ENV', 'production')
		expect(renderPage('abbildung-4-der-entwurf')).not.toContain(label)
	})
})
