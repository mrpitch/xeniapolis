import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

import { Header } from './header'

const pathname = vi.hoisted(() => ({ current: '/' }))
vi.mock('next/navigation', () => ({ usePathname: () => pathname.current }))

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')

const straenge = buildContentGraph(path.join(fixturesDir, 'straenge'))

function renderHeader(documentId: string | undefined, currentPath: string) {
	pathname.current = currentPath
	return renderToStaticMarkup(
		<Header
			siteName="Testname"
			strangHeader={straenge.getHeader(documentId)}
			repositoryUrl={straenge.site.repository}
		/>,
	)
}

function menuUrls(html: string) {
	return [...html.matchAll(/<nav[^>]*aria-label="Hauptnavigation".*?<\/nav>/g)].map((menu) =>
		[...menu[0].matchAll(/href="([^"]*)"/g)].map((link) => link[1]),
	)
}

describe('Header', () => {
	it.each([
		{
			strang: 'the Wissensstadt',
			documentId: 'wissensstadt/zweite-seite',
			tagline: 'Test-Tagline',
			menu: ['/wissensstadt/eine-seite'],
		},
		{
			strang: 'the Atelier',
			documentId: 'atelier-fuer-innovationen/ein-werk/ein-teil',
			tagline: 'Atelier-Tagline',
			menu: ['/atelier-fuer-innovationen/ein-werk'],
		},
	])('shows tagline and Menu of $strang, on desktop and mobile', (expected) => {
		const html = renderHeader(expected.documentId, '/')

		expect(html.match(new RegExp(`>${expected.tagline}<`, 'g'))).toHaveLength(2)
		expect(menuUrls(html)).toEqual([expected.menu, expected.menu])
	})

	it('shows no tagline and both Stränge as the Menu outside them', () => {
		const html = renderHeader('impressum', '/impressum')
		const menu = ['/wissensstadt', '/atelier-fuer-innovationen']

		expect(html).toContain('>Testname</span></span></a>')
		expect(menuUrls(html)).toEqual([menu, menu])
		expect(html).not.toContain('aria-current')
	})

	it('marks no Strang on a 404 page, whose address may lie inside one', () => {
		expect(renderHeader(undefined, '/wissensstadt/gibt-es-nicht')).not.toContain('aria-current')
	})

	it('has the Strang switcher beside the logo, outside its link', () => {
		const html = renderHeader('wissensstadt', '/wissensstadt')

		expect(html.match(/<\/a><button[^>]*aria-label="Strang wechseln"/g)).toHaveLength(2)
	})

	it('renders the wortmarke and marks the area for the current path, on desktop and mobile', () => {
		const graph = buildContentGraph(path.join(fixturesDir, 'header-valid'))
		const strangHeader = graph.getHeader('wissensstadt')
		const rundgaenge = strangHeader.menu.find((item) => item.label === 'Rundgänge')
		if (!rundgaenge) throw new Error('fixture header Menu is missing Rundgänge')
		pathname.current = `${rundgaenge.url}/station`

		const html = renderToStaticMarkup(
			<Header
				siteName="Testname"
				strangHeader={strangHeader}
				repositoryUrl={graph.site.repository}
			/>,
		)

		expect(html).toContain('data-slot="header"')
		expect(html).toContain('data-slot="mobile-header"')
		expect(html.match(/data-slot="wortmarke"/g)).toHaveLength(2)
		// One marked entry in the desktop menu and one in the mobile panel.
		expect(html.match(/aria-current="page"/g)).toHaveLength(2)
	})

	it('marks nothing on the Startseite', () => {
		const graph = buildContentGraph(path.join(fixturesDir, 'header-valid'))
		pathname.current = '/'

		const html = renderToStaticMarkup(
			<Header
				siteName="Testname"
				strangHeader={graph.getHeader('wissensstadt')}
				repositoryUrl={graph.site.repository}
			/>,
		)

		expect(html).not.toContain('aria-current="page"')
	})
})
