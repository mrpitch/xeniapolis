import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ContentGraph } from '@/lib/content'
import { buildContentGraph } from '@/lib/content'

const pathname = vi.hoisted(() => ({ current: '/' }))
vi.mock('next/navigation', () => ({
	usePathname: () => pathname.current,
	useRouter: () => ({ push: () => {} }),
}))

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const fixtureGraph = buildContentGraph(path.join(fixturesDir, 'footer-valid'))
const straengeGraph = buildContentGraph(path.join(fixturesDir, 'straenge'))
const current = vi.hoisted(() => ({ graph: undefined as ContentGraph | undefined }))

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => current.graph ?? fixtureGraph,
}))

// Renders nothing before the reader's own visits are known; here only its place counts.
vi.mock('@/components/reading-state/wege-menu-status', () => ({
	WegeMenuStatus: () => 'Ihre Wege',
}))

const { SiteShell } = await import('./site-shell')

describe('SiteShell', () => {
	afterEach(() => {
		current.graph = undefined
	})

	it.each([
		{
			page: 'a page of the Atelier',
			documentId: 'atelier-fuer-innovationen/ein-werk',
			tagline: 'Atelier-Tagline',
			homeUrl: '/atelier-fuer-innovationen',
			menuUrls: ['/atelier-fuer-innovationen/ein-werk'],
		},
		{
			page: 'a page of the Wissensstadt',
			documentId: 'wissensstadt/zweite-seite',
			tagline: 'Test-Tagline',
			homeUrl: '/wissensstadt',
			menuUrls: ['/wissensstadt/eine-seite'],
		},
		{
			page: 'a shared page',
			documentId: 'impressum',
			tagline: undefined,
			homeUrl: '/wissensstadt',
			menuUrls: ['/wissensstadt', '/atelier-fuer-innovationen'],
		},
	])(
		'shows tagline, logo link and header Menu of the Strang on $page',
		({ documentId, tagline, homeUrl, menuUrls }) => {
			current.graph = straengeGraph

			const html = renderToStaticMarkup(
				<SiteShell documentId={documentId}>
					<main>content</main>
				</SiteShell>,
			)
			const wortmarken = [...html.matchAll(/<a[^>]*data-slot="wortmarke".*?<\/a>/g)].map(
				(match) => match[0],
			)
			const menus = [...html.matchAll(/<nav[^>]*aria-label="Hauptnavigation".*?<\/nav>/g)].map(
				(match) => [...match[0].matchAll(/href="([^"]*)"/g)].map((link) => link[1]),
			)

			// Desktop header, mobile header and footer.
			expect(wortmarken).toHaveLength(3)
			for (const wortmarke of wortmarken) {
				expect(wortmarke).toContain(`href="${homeUrl}"`)
				if (tagline) expect(wortmarke).toContain(`>${tagline}<`)
				else expect(wortmarke).not.toMatch(/Tagline/)
			}
			// Desktop header and mobile panel.
			expect(menus).toEqual([menuUrls, menuUrls])
		},
	)

	it('offers "Ihre Wege" in the Wissensstadt only', () => {
		current.graph = straengeGraph
		function render(documentId: string | undefined) {
			return renderToStaticMarkup(
				<SiteShell documentId={documentId}>
					<main>content</main>
				</SiteShell>,
			)
		}

		// Desktop header and mobile panel.
		expect(render('wissensstadt/eine-seite').match(/Ihre Wege/g)).toHaveLength(2)
		expect(render('atelier-fuer-innovationen/ein-werk')).not.toContain('Ihre Wege')
		expect(render('impressum')).not.toContain('Ihre Wege')
		expect(render(undefined)).not.toContain('Ihre Wege')
	})

	it('wraps its children with the site Header and Footer, in that order', () => {
		const html = renderToStaticMarkup(
			<SiteShell documentId={undefined}>
				<main data-testid="page-content">content</main>
			</SiteShell>,
		)

		const headerIndex = html.indexOf('data-slot="header"')
		const contentIndex = html.indexOf('data-testid="page-content"')
		const footerIndex = html.indexOf('data-slot="footer"')

		expect(headerIndex).toBeGreaterThanOrEqual(0)
		expect(contentIndex).toBeGreaterThan(headerIndex)
		expect(footerIndex).toBeGreaterThan(contentIndex)
	})

	it('shows the Werkzeugleiste and its Darstellung trigger in both the desktop and the mobile header', () => {
		const html = renderToStaticMarkup(
			<SiteShell documentId={undefined}>
				<main>content</main>
			</SiteShell>,
		)

		expect(html.match(/data-slot="werkzeugleiste"/g)).toHaveLength(2)
		expect(html.match(/aria-label="Darstellung wählen"/g)).toHaveLength(2)
	})

	it('links the Werkzeugleiste GitHub icon, the mobile panel fallback and the footer text link to the same repository address, each opening in a new tab', () => {
		const html = renderToStaticMarkup(
			<SiteShell documentId={undefined}>
				<main>content</main>
			</SiteShell>,
		)

		const repositoryUrl = fixtureGraph.site.repository
		const links = [
			...html.matchAll(new RegExp(`<a[^>]*href="${repositoryUrl}"[^>]*>.*?</a>`, 'g')),
		].map((match) => match[0])

		// The Werkzeugleiste icon link, rendered once for the desktop header
		// and once for the mobile navbar, the mobile panel's fallback icon
		// link, and the footer text link.
		expect(links).toHaveLength(4)
		for (const link of links) {
			expect(link).toContain('target="_blank"')
			expect(link).toContain('rel="noopener noreferrer"')
		}

		expect(
			links.filter((link) => link.includes('aria-label="Projekt auf GitHub ansehen"')),
		).toHaveLength(3)
		expect(links.filter((link) => link.endsWith('>GitHub</a>'))).toHaveLength(1)
	})
})
