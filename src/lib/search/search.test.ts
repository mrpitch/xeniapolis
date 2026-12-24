import { describe, expect, it, vi } from 'vitest'

import type { PagefindApi, PagefindResultData } from './pagefind-client'

const { loadPagefind } = vi.hoisted(() => ({ loadPagefind: vi.fn() }))
vi.mock('./pagefind-client', () => ({ loadPagefind }))

const { preloadSearch, search } = await import('./search')

function fakeResult(id: string, data: PagefindResultData) {
	return { id, data: () => Promise.resolve(data) }
}

function fakeData(
	overrides: Partial<PagefindResultData> & { slug?: string } = {},
): PagefindResultData {
	const { slug = 'seite', ...rest } = overrides
	return {
		url: `/${slug}.html`,
		excerpt: 'Ein <mark>Treffer</mark>.',
		meta: { title: 'Seite', type: 'Aufsatz', place: 'Bibliothek' },
		filters: {},
		sub_results: [],
		...rest,
	}
}

function stubPagefind(api: Partial<PagefindApi>) {
	loadPagefind.mockResolvedValue({
		search: vi.fn().mockResolvedValue({ results: [] }),
		preload: vi.fn().mockResolvedValue(undefined),
		...api,
	})
}

describe('search', () => {
	it('maps a hit from the raw Pagefind fragment, with the .html suffix stripped', async () => {
		stubPagefind({
			search: vi.fn().mockResolvedValue({
				results: [
					fakeResult(
						'1',
						fakeData({
							slug: 'der-grosse-basar',
							meta: { title: 'Der große Basar', type: 'Aufsatz', place: 'Basar' },
							filters: { strang: ['Städte des Wissens'] },
						}),
					),
				],
			}),
		})

		const response = await search('Wissen')

		expect(response.query).toBe('Wissen')
		expect(response.total).toBe(1)
		expect(response.hasMore).toBe(false)
		expect(response.hits).toEqual([
			{
				id: '1',
				url: '/der-grosse-basar',
				title: 'Der große Basar',
				type: 'Aufsatz',
				strang: 'Städte des Wissens',
				place: 'Basar',
				werk: undefined,
				teil: undefined,
				excerpt: 'Ein <mark>Treffer</mark>.',
				subResults: [],
			},
		])
	})

	it('keeps the #anchor fragment when stripping .html off a sub-result url', async () => {
		stubPagefind({
			search: vi.fn().mockResolvedValue({
				results: [
					fakeResult(
						'1',
						fakeData({
							sub_results: [
								{
									title: '# Eine Überschrift',
									url: '/der-grosse-basar.html#eine-ueberschrift',
									excerpt: '… Überschrift-Auszug …',
									weighted_locations: [{ balanced_score: 1 }],
								},
							],
						}),
					),
				],
			}),
		})

		const { hits } = await search('Wissen')

		expect(hits[0]?.subResults).toEqual([
			{
				title: '# Eine Überschrift',
				url: '/der-grosse-basar#eine-ueberschrift',
				excerpt: '… Überschrift-Auszug …',
			},
		])
	})

	it('reads Strang and Werk from the filters and the Teil from the metadata', async () => {
		stubPagefind({
			search: vi.fn().mockResolvedValue({
				results: [
					fakeResult(
						'1',
						fakeData({
							meta: { title: 'Das Dach', type: 'Teil', teil: 'Teil II' },
							filters: { strang: ['Atelier für Innovationen'], werk: ['Das Haus am Hang'] },
						}),
					),
				],
			}),
		})

		const { hits } = await search('Wind')

		expect(hits[0]).toMatchObject({
			strang: 'Atelier für Innovationen',
			werk: 'Das Haus am Hang',
			teil: 'Teil II',
		})
	})

	it('sets no filter, so a search covers both Stränge', async () => {
		const searchFn = vi.fn().mockResolvedValue({ results: [] })
		stubPagefind({ search: searchFn })

		await search('Wind')

		expect(searchFn.mock.calls).toEqual([['Wind']])
	})

	it('searches one Werk only, with every variant of the query', async () => {
		const searchFn = vi.fn().mockResolvedValue({ results: [] })
		stubPagefind({ search: searchFn })

		await search('Tür', { werk: 'Das Haus am Hang' })

		const options = { filters: { werk: 'Das Haus am Hang' } }
		expect(searchFn.mock.calls).toEqual([
			['Tür', options],
			['thür', options],
		])
	})

	it.each([
		{ best: 'the chapter with the strongest matches', scores: [1, 2, 5], url: '/teil#zwei' },
		{ best: 'the first of two equal chapters', scores: [1, 4, 4], url: '/teil#eins' },
		{ best: 'the top of the page', scores: [7, 2, 5], url: '/teil' },
	])('opens a hit at $best', async ({ scores, url }) => {
		const urls = ['/teil.html', '/teil.html#eins', '/teil.html#zwei']
		stubPagefind({
			search: vi.fn().mockResolvedValue({
				results: [
					fakeResult(
						'1',
						fakeData({
							slug: 'teil',
							sub_results: urls.map((subUrl, index) => ({
								title: subUrl,
								url: subUrl,
								excerpt: `Auszug ${subUrl}`,
								weighted_locations: [{ balanced_score: scores[index] }],
							})),
						}),
					),
				],
			}),
		})

		const { hits } = await search('Wind')

		expect(hits[0]?.url).toBe(url)
		expect(hits[0]?.excerpt).toBe(`Auszug ${url.replace('/teil', '/teil.html')}`)
	})

	it('pages through results 5 at a time and resolves the next page only when asked', async () => {
		const dataSpies = Array.from({ length: 7 }, () => vi.fn().mockResolvedValue(fakeData()))
		const results = dataSpies.map((data, i) => ({ id: String(i), data }))
		stubPagefind({ search: vi.fn().mockResolvedValue({ results }) })

		const first = await search('Wissen')

		expect(first.total).toBe(7)
		expect(first.hits).toHaveLength(5)
		expect(first.hasMore).toBe(true)
		dataSpies.slice(5).forEach((data) => expect(data).not.toHaveBeenCalled())

		const second = await first.loadMore()

		expect(second.hits).toHaveLength(2)
		expect(second.hasMore).toBe(false)
	})

	it('reports no more results once every hit has been resolved', async () => {
		stubPagefind({
			search: vi.fn().mockResolvedValue({
				results: [fakeResult('1', fakeData()), fakeResult('2', fakeData())],
			}),
		})

		const response = await search('Wissen')

		expect(response.hits).toHaveLength(2)
		expect(response.hasMore).toBe(false)
	})
})

describe('search: query-rewrite merge (#283)', () => {
	it('queries Pagefind once per rewritten variant and merges distinct hits, original query first', async () => {
		const searchFn = vi.fn((term: string) =>
			Promise.resolve({
				results:
					term === 'Tür'
						? [fakeResult('tür-hit', fakeData({ slug: 'tuer-seite' }))]
						: term === 'thür'
							? [fakeResult('thür-hit', fakeData({ slug: 'thuer-seite' }))]
							: [],
			}),
		)
		stubPagefind({ search: searchFn })

		const response = await search('Tür')

		expect(searchFn).toHaveBeenCalledWith('Tür')
		expect(searchFn).toHaveBeenCalledWith('thür')
		expect(searchFn).toHaveBeenCalledTimes(2)
		expect(response.hits.map((hit) => hit.id)).toEqual(['tür-hit', 'thür-hit'])
	})

	it('de-duplicates a hit both the original query and a variant find, keeping one copy', async () => {
		const searchFn = vi.fn().mockResolvedValue({
			results: [fakeResult('shared-hit', fakeData())],
		})
		stubPagefind({ search: searchFn })

		const response = await search('Tür')

		expect(response.total).toBe(1)
		expect(response.hits).toHaveLength(1)
	})

	it('logs an exhausted query with no results to the console in dev builds only', async () => {
		stubPagefind({ search: vi.fn().mockResolvedValue({ results: [] }) })
		const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)

		vi.stubEnv('NODE_ENV', 'development')
		await search('qqzzxxnonexistentgibberish')
		expect(log).toHaveBeenCalledWith(expect.stringContaining('qqzzxxnonexistentgibberish'))

		log.mockClear()
		vi.stubEnv('NODE_ENV', 'production')
		await search('qqzzxxnonexistentgibberish')
		expect(log).not.toHaveBeenCalled()

		log.mockRestore()
		vi.unstubAllEnvs()
	})
})

describe('preloadSearch', () => {
	it('loads Pagefind and asks it to preload, without running a search', async () => {
		const preload = vi.fn().mockResolvedValue(undefined)
		const searchFn = vi.fn()
		stubPagefind({ preload, search: searchFn })

		await preloadSearch()

		expect(preload).toHaveBeenCalled()
		expect(searchFn).not.toHaveBeenCalled()
	})
})
