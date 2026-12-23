import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

vi.mock('next/navigation', () => ({
	usePathname: () => '/unbekannt',
	useRouter: () => ({ push: () => {} }),
}))

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const graph = buildContentGraph(path.join(fixturesDir, 'without-root'))

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => graph,
}))

const { default: NotFound } = await import('./not-found')

describe('NotFound', () => {
	it('links the logo and the home button to the Wissensstadt without a document at "/"', () => {
		const html = renderToStaticMarkup(<NotFound />)
		const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'))

		expect(html).toMatch(/<a[^>]*data-slot="wortmarke"[^>]*href="\/wissensstadt"/)
		expect(main).toContain('href="/wissensstadt"')
		expect(html).not.toContain('href="/"')
	})
})
