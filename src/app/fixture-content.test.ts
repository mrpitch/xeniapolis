import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

// The static export fails for a dynamic route without a page, so the fixture content directory
// needs a document for each one. The routes come from the file system: a new one is checked too.

interface Route {
	generateStaticParams: () => unknown[]
}

const routes = import.meta.glob<Route>('./**/\\[*\\]/page.tsx')

beforeAll(() => {
	vi.stubEnv('CONTENT_DIR', 'e2e/__fixtures__/content')
})

afterAll(() => {
	vi.unstubAllEnvs()
})

describe('the fixture content directory', () => {
	it('is checked against the dynamic routes', () => {
		expect(Object.keys(routes)).toContain('./(site)/wissensstadt/stadt/[viertel]/page.tsx')
	})

	// The first page loads every component, which takes seconds on a busy machine.
	it.each(Object.entries(routes))(
		'has a document for %s',
		async (_file, load) => {
			const { generateStaticParams } = await load()

			expect(generateStaticParams()).not.toHaveLength(0)
		},
		20_000,
	)
})
