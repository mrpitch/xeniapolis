import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

const pathname = vi.hoisted(() => ({ current: '/' }))
vi.mock('next/navigation', () => ({
	usePathname: () => pathname.current,
	useRouter: () => ({ push: () => {} }),
}))

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const fixtureGraph = buildContentGraph(path.join(fixturesDir, 'footer-valid'))

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => fixtureGraph,
}))

const { SiteShell } = await import('./site-shell')

describe('SiteShell', () => {
	it('wraps its children with the site Header and Footer, in that order', () => {
		const html = renderToStaticMarkup(
			<SiteShell>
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
			<SiteShell>
				<main>content</main>
			</SiteShell>,
		)

		expect(html.match(/data-slot="werkzeugleiste"/g)).toHaveLength(2)
		expect(html.match(/aria-label="Darstellung wählen"/g)).toHaveLength(2)
	})

	it('links the Werkzeugleiste GitHub icon, the mobile panel fallback and the footer text link to the same repository address, each opening in a new tab', () => {
		const html = renderToStaticMarkup(
			<SiteShell>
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
