import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'

import { ContentValidationError } from './errors'
import type { ContentGraph } from './graph'
import { buildContentGraph, contentGraph } from './graph'
import { flattenNavigation } from './sitemap'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')

describe('contentGraph', () => {
	afterEach(() => {
		vi.unstubAllEnvs()
	})

	it('reads the directory CONTENT_DIR names', () => {
		vi.stubEnv('NODE_ENV', 'development')
		vi.stubEnv('CONTENT_DIR', 'src/lib/content/__fixtures__/valid')

		expect(contentGraph().getSeite('wissensstadt/kontakt')).toBeDefined()
	})
})

describe('buildContentGraph', () => {
	it('resolves a valid Seite to its ID and URL', () => {
		const graph = buildContentGraph(path.join(fixturesDir, 'valid'))

		const start = graph.getSeite('wissensstadt')
		expect(start?.id).toBe('wissensstadt')
		expect(start?.url).toBe('/wissensstadt')
		expect(start?.title).toBe('Start')

		const kontakt = graph.getSeite('wissensstadt/kontakt')
		expect(kontakt?.id).toBe('wissensstadt/kontakt')
		expect(kontakt?.url).toBe('/wissensstadt/kontakt')
		expect(kontakt?.shortTitle).toBe('Kontakt')
		expect(kontakt?.body).toContain('Testinhalt')
	})

	it('fails invalid frontmatter with the file, field and reason', () => {
		expect.assertions(4)

		try {
			buildContentGraph(path.join(fixturesDir, 'invalid'))
		} catch (error) {
			expect(error).toBeInstanceOf(ContentValidationError)
			const validationError = error as ContentValidationError
			expect(validationError.file).toBe(path.join('wissensstadt', 'kontakt', 'index.mdx'))
			expect(validationError.field).toBe('description')
			expect(validationError.reason).toMatch(/string/i)
		}
	})

	describe('areaIds', () => {
		it.each([
			['start', '/wissensstadt'],
			['stadt', '/wissensstadt/stadt'],
			['rundgaenge', '/wissensstadt/rundgaenge'],
			['themen', '/wissensstadt/themen'],
		] as const)('leads to the landing Seite of %s', (area, url) => {
			const graph = buildContentGraph(path.join(fixturesDir, 'drafts-all-types'))

			expect(graph.getSeite(graph.areaIds[area])?.url).toBe(url)
		})

		it("names the folder each area's documents sit in", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'sitemap-all-types'))
			const { areaIds } = graph

			expect(graph.getViertel(`${areaIds.stadt}/ein-viertel`)).toBeDefined()
			expect(graph.getKapitel(`${areaIds.leitthema}/ein-kapitel`)).toBeDefined()
			expect(graph.getThema(`${areaIds.themen}/ein-thema`)).toBeDefined()
			expect(graph.getRundgang(`${areaIds.rundgaenge}/ein-rundgang`)).toBeDefined()
			expect(graph.getDossier(`${areaIds.bibliothek}/dossiers/ein-dossier`)).toBeDefined()
			expect(graph.getEreignis(`${areaIds.chronik}/ein-ereignis`)).toBeDefined()
		})
	})

	it.each([
		{ fixture: 'misplaced-area-folder', folder: 'stadt', belongsAt: 'wissensstadt/stadt' },
		{
			fixture: 'misplaced-area-folder-in-atelier',
			folder: 'atelier-fuer-innovationen/themen',
			belongsAt: 'wissensstadt/themen',
		},
	])(
		'fails for an area folder of the Wissensstadt outside its Strang, naming it: $folder',
		({ fixture, folder, belongsAt }) => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, fixture))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(folder)
				expect(validationError.field).toBe('(area-folder)')
				expect(validationError.reason).toContain(belongsAt)
			}
		},
	)

	describe('Strang', () => {
		const graph = buildContentGraph(path.join(fixturesDir, 'straenge'))

		it.each([
			['wissensstadt', 'wissensstadt'],
			['wissensstadt/eine-seite', 'wissensstadt'],
			['atelier-fuer-innovationen', 'atelier-fuer-innovationen'],
			['atelier-fuer-innovationen/ein-werk', 'atelier-fuer-innovationen'],
			['', 'shared'],
			['impressum', 'shared'],
			['impressum/wissensstadt', 'shared'],
			['wissensstadt-archiv', 'shared'],
		])('decides by the top folder alone: "%s" is %s', (id, strang) => {
			expect(graph.getStrang(id)).toBe(strang)
		})

		it.each([
			['sitemap-all-types', 'wissensstadt/stadt/ein-viertel'],
			['sitemap-all-types', 'wissensstadt/stadt/zentrum'],
			['sitemap-all-types', 'wissensstadt/leitthema/ein-kapitel'],
			['sitemap-all-types', 'wissensstadt/leitthema/ein-kapitel/ein-abschnitt'],
			['sitemap-all-types', 'wissensstadt/rundgaenge/ein-rundgang'],
			['sitemap-all-types', 'wissensstadt/rundgaenge/ein-rundgang/eine-station'],
			['sitemap-all-types', 'wissensstadt/themen/ein-thema'],
			['sitemap-all-types', 'wissensstadt/bibliothek/aufsaetze/ein-aufsatz'],
			['sitemap-all-types', 'wissensstadt/bibliothek/dossiers/ein-dossier'],
			['sitemap-all-types', 'wissensstadt/bibliothek/mosaik-bausteine/ein-baustein'],
			['sitemap-all-types', 'wissensstadt/chronik/ein-ereignis'],
			['bibliothek-valid', 'wissensstadt/mitwirkende/eine-person'],
			['dossier-eintrag-order-valid', 'wissensstadt/bibliothek/dossiers/ein-dossier/zweiter'],
		])('answers for every content type: %s, %s', (fixture, id) => {
			const fixtureGraph = buildContentGraph(path.join(fixturesDir, fixture))

			expect(fixtureGraph.getStrang(id)).toBe('wissensstadt')
		})

		it('has no answer for an unknown document, nor for a Draft in a production graph', () => {
			const development = buildContentGraph(path.join(fixturesDir, 'straenge'), {
				development: true,
			})

			expect(graph.getStrang('wissensstadt/unbekannt')).toBeUndefined()
			expect(graph.getStrang('wissensstadt/ein-entwurf')).toBeUndefined()
			expect(development.getStrang('wissensstadt/ein-entwurf')).toBe('wissensstadt')
		})

		it('decides by location what is an Einstieg, a Werk and a Teil', () => {
			expect(graph.resolveUrl('/atelier-fuer-innovationen')?.kind).toBe('seite')
			expect(graph.resolveUrl('/atelier-fuer-innovationen/ein-werk')?.kind).toBe('werk')
			expect(graph.resolveUrl('/atelier-fuer-innovationen/ein-werk/ein-teil')?.kind).toBe('teil')
		})
	})

	describe('Front page of a Strang (issue #331)', () => {
		const withRoot = buildContentGraph(path.join(fixturesDir, 'straenge'))
		const withoutRoot = buildContentGraph(path.join(fixturesDir, 'straenge-without-root'))
		const trees = [
			{ tree: 'with', graph: withRoot, root: '' },
			{ tree: 'without', graph: withoutRoot, root: 'wissensstadt' },
		]

		function trailIds(graph: ContentGraph, id: string) {
			return graph.getBreadcrumbs(id).map((link) => link.id)
		}

		it.each(trees)(
			'starts the breadcrumbs of a document in a Strang there, $tree a document at "/"',
			({ graph }) => {
				expect(trailIds(graph, 'wissensstadt/eine-seite')).toEqual([
					'wissensstadt',
					'wissensstadt/eine-seite',
				])
				expect(trailIds(graph, 'wissensstadt/stadt/zentrum')).toEqual([
					'wissensstadt',
					'wissensstadt/stadt/zentrum',
				])
				expect(trailIds(graph, 'wissensstadt')).toEqual(['wissensstadt'])
				expect(trailIds(graph, 'atelier-fuer-innovationen/ein-werk')).toEqual([
					'atelier-fuer-innovationen',
					'atelier-fuer-innovationen/ein-werk',
				])
			},
		)

		it.each(trees)(
			'starts the breadcrumbs of a shared page at the root Seite, $tree a document at "/"',
			({ graph, root }) => {
				expect(trailIds(graph, 'impressum')).toEqual([root, 'impressum'])
				expect(trailIds(graph, 'datenschutz')).toEqual([root, 'datenschutz'])
			},
		)

		it.each(trees)(
			'keeps previous/next inside the Strang, below its front page, $tree a document at "/"',
			({ graph }) => {
				expect(graph.getPrevious('wissensstadt/eine-seite')).toBeUndefined()
				expect(graph.getNext('wissensstadt/eine-seite')?.id).toBe('wissensstadt/zweite-seite')
				expect(graph.getNext('wissensstadt/zweite-seite')).toBeUndefined()
				for (const id of ['wissensstadt', 'atelier-fuer-innovationen']) {
					expect(graph.getPrevious(id)).toBeUndefined()
					expect(graph.getNext(id)).toBeUndefined()
				}
			},
		)

		it.each(trees)(
			'walks previous/next of shared pages past the front pages, $tree a document at "/"',
			({ graph }) => {
				expect(graph.getPrevious('datenschutz')).toBeUndefined()
				expect(graph.getNext('datenschutz')?.id).toBe('impressum')
			},
		)

		it('keeps a Strang whose front page is a Draft apart from the shared pages', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'straenge-draft-front-page'))

			expect(trailIds(graph, 'wissensstadt/eine-seite')).toEqual(['', 'wissensstadt/eine-seite'])
			expect(graph.getPrevious('wissensstadt/eine-seite')).toBeUndefined()
			expect(graph.getNext('wissensstadt/eine-seite')).toBeUndefined()
		})

		it('lists every published page once in the Sitemap with a document at "/"', () => {
			expect(flattenNavigation(withRoot.sitemap).map((link) => link.id)).toEqual([
				'',
				'atelier-fuer-innovationen',
				'atelier-fuer-innovationen/ein-werk',
				'atelier-fuer-innovationen/ein-werk/ein-teil',
				'datenschutz',
				'impressum',
				'impressum/wissensstadt',
				'wissensstadt-archiv',
				'sitemap',
				'wissensstadt',
				'wissensstadt/eine-seite',
				'wissensstadt/zweite-seite',
				'wissensstadt/stadt/zentrum',
			])
		})

		it('lists every published page once in the Sitemap without a document at "/"', () => {
			expect(flattenNavigation(withoutRoot.sitemap).map((link) => link.id)).toEqual([
				'wissensstadt',
				'wissensstadt/eine-seite',
				'wissensstadt/zweite-seite',
				'atelier-fuer-innovationen',
				'atelier-fuer-innovationen/ein-werk',
				'atelier-fuer-innovationen/ein-werk/ein-teil',
				'datenschutz',
				'impressum',
				'sitemap',
				'wissensstadt/stadt/zentrum',
			])
		})

		it.each([
			['with', withRoot, ['', 'datenschutz', 'impressum', 'wissensstadt-archiv', 'sitemap']],
			['without', withoutRoot, ['datenschutz', 'impressum', 'sitemap']],
		])(
			'groups the Sitemap by Strang, front page first, the shared pages last: %s a document at "/"',
			(_, graph, shared) => {
				expect(
					graph.sitemapGroups.map(({ strang, nodes }) => [strang, nodes.map(({ id }) => id)]),
				).toEqual([
					[
						'wissensstadt',
						[
							'wissensstadt',
							'wissensstadt/eine-seite',
							'wissensstadt/zweite-seite',
							'wissensstadt/stadt/zentrum',
						],
					],
					[
						'atelier-fuer-innovationen',
						['atelier-fuer-innovationen', 'atelier-fuer-innovationen/ein-werk'],
					],
					['shared', shared],
				])
			},
		)

		it('lists every page of the Sitemap once in its groups, under its own Strang', () => {
			for (const graph of [withRoot, withoutRoot]) {
				const listed = graph.sitemapGroups.flatMap(({ strang, nodes }) =>
					nodes.flatMap(flattenNavigation).map(({ id }) => ({ id, strang })),
				)

				expect(listed.map(({ id }) => id).toSorted()).toEqual(
					flattenNavigation(graph.sitemap)
						.map(({ id }) => id)
						.toSorted(),
				)
				for (const { id, strang } of listed) expect(graph.getStrang(id)).toBe(strang)
			}
		})

		it('has a Menu per Strang, labelled with its tagline', () => {
			expect(withRoot.strangMenus).toEqual([
				{
					strang: 'wissensstadt',
					label: 'Test-Tagline',
					links: [expect.objectContaining({ url: '/wissensstadt/eine-seite' })],
				},
				{
					strang: 'atelier-fuer-innovationen',
					label: 'Atelier-Tagline',
					links: [expect.objectContaining({ url: '/atelier-fuer-innovationen/ein-werk' })],
				},
			])
		})

		it('treats a Draft at "/" as no document there, and keeps it out of the Sitemap in dev', () => {
			const directory = path.join(fixturesDir, 'straenge-draft-root')
			const production = buildContentGraph(directory)
			const development = buildContentGraph(directory, { development: true })

			expect(production.navigation.url).toBe('/wissensstadt')
			expect(trailIds(production, 'impressum')).toEqual(['wissensstadt', 'impressum'])
			expect(development.navigation.url).toBe('/')
			expect(development.sitemap).toEqual(production.sitemap)
		})

		it('answers with the front page of a Strang, or the root Seite where there is none', () => {
			const withoutAtelier = buildContentGraph(path.join(fixturesDir, 'valid'))

			expect(withRoot.getFrontPage('wissensstadt').url).toBe('/wissensstadt')
			expect(withRoot.getFrontPage('shared').url).toBe('/')
			expect(withoutRoot.getFrontPage('atelier-fuer-innovationen').url).toBe(
				'/atelier-fuer-innovationen',
			)
			expect(withoutRoot.getFrontPage('shared').url).toBe('/wissensstadt')
			expect(withoutAtelier.getFrontPage('atelier-fuer-innovationen').url).toBe('/wissensstadt')
		})

		it.each([
			{
				fixture: 'front-page-unknown',
				strang: 'wissensstadt',
				reason: /nichtvorhanden/,
				problem: 'names no document',
			},
			{
				fixture: 'front-page-missing',
				strang: 'atelier-fuer-innovationen',
				reason: /no front page/,
				problem: 'is missing for a Strang with published content',
			},
			{
				fixture: 'front-page-draft',
				strang: 'atelier-fuer-innovationen',
				reason: /Draft/,
				problem: 'is a Draft in a Strang with published content',
			},
		])('fails when a configured front page $problem', ({ fixture, strang, reason }) => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, fixture))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe('site.json')
				expect(validationError.field).toBe(`straenge.${strang}.frontPageId`)
				expect(validationError.reason).toMatch(reason)
			}
		})

		it.each([{ development: true }, { development: false }])(
			'needs no front page for a Strang that holds only Drafts, development: $development',
			({ development }) => {
				const graph = buildContentGraph(path.join(fixturesDir, 'front-page-strang-of-drafts'), {
					development,
				})

				expect(graph.getFrontPage('atelier-fuer-innovationen').url).toBe('/wissensstadt')
			},
		)

		it('still builds in dev when the only front page is a Draft', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'straenge-without-front-page'), {
				development: true,
			})

			expect(graph.navigation.url).toBe('/wissensstadt')
			expect(graph.sitemap.children.map((link) => link.id)).toEqual([
				'impressum',
				'wissensstadt/stadt/zentrum',
			])
		})

		it('fails without a published document at "/" or at the top folder of the Wissensstadt', () => {
			expect.assertions(3)

			try {
				buildContentGraph(path.join(fixturesDir, 'straenge-without-front-page'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe('wissensstadt/index.mdx')
				expect(validationError.field).toBe('(root-seite)')
			}
		})
	})

	describe('Header of a page (issue #301)', () => {
		const graph = buildContentGraph(path.join(fixturesDir, 'straenge'))
		const straenge = [
			{ strang: 'wissensstadt', url: '/wissensstadt', label: 'Test-Tagline' },
			{
				strang: 'atelier-fuer-innovationen',
				url: '/atelier-fuer-innovationen',
				label: 'Atelier-Tagline',
			},
		]

		it('takes tagline, home link and header Menu from the Strang of the document', () => {
			expect(graph.getHeader('wissensstadt/eine-seite')).toEqual({
				strang: 'wissensstadt',
				tagline: 'Test-Tagline',
				homeUrl: '/wissensstadt',
				menu: [{ url: '/wissensstadt/eine-seite', label: 'Eine Seite' }],
				straenge,
				overviewUrl: '/',
			})
			expect(graph.getHeader('atelier-fuer-innovationen/ein-werk')).toEqual({
				strang: 'atelier-fuer-innovationen',
				tagline: 'Atelier-Tagline',
				homeUrl: '/atelier-fuer-innovationen',
				menu: [{ url: '/atelier-fuer-innovationen/ein-werk', label: 'Ein Werk' }],
				straenge,
				overviewUrl: '/',
			})
		})

		it('has no Strang, no tagline and the Stränge as its Menu for a shared page and for no document', () => {
			const shared = {
				strang: undefined,
				tagline: undefined,
				homeUrl: '/',
				menu: straenge,
				straenge,
				overviewUrl: '/',
			}

			expect(graph.getHeader('')).toEqual(shared)
			expect(graph.getHeader('impressum')).toEqual(shared)
			expect(graph.getHeader(undefined)).toEqual(shared)
		})

		it('has no overview, and the Wissensstadt as home of shared pages, without a document at "/"', () => {
			const header = buildContentGraph(path.join(fixturesDir, 'valid')).getHeader(undefined)

			expect(header.overviewUrl).toBeUndefined()
			expect(header.homeUrl).toBe('/wissensstadt')
		})

		it('fails when the Landingpage has no text for a Strang it shows', () => {
			expect(() =>
				buildContentGraph(path.join(fixturesDir, 'landingpage-missing-strang-text')),
			).toThrow(/index\.mdx.*strangTexte\.wissensstadt/)
		})

		it('leaves out a Strang without published content', () => {
			const directory = path.join(fixturesDir, 'atelier-without-werk')
			const { straenge, menu } = buildContentGraph(directory).getHeader(undefined)

			expect(straenge.map(({ strang }) => strang)).toEqual(['wissensstadt'])
			expect(menu).toEqual(straenge)
		})

		it('lists a Strang of Drafts in dev once it has a front page', () => {
			function strangNames(fixture: string) {
				return buildContentGraph(path.join(fixturesDir, fixture), { development: true })
					.getHeader(undefined)
					.straenge.map(({ strang }) => strang)
			}

			expect(strangNames('atelier-without-werk')).toEqual([
				'wissensstadt',
				'atelier-fuer-innovationen',
			])
			expect(strangNames('valid')).toEqual(['wissensstadt'])
		})

		it('links home to the configured front page from that page itself', () => {
			const onlyWissensstadt = buildContentGraph(path.join(fixturesDir, 'valid'))

			expect(onlyWissensstadt.getHeader('wissensstadt').homeUrl).toBe('/wissensstadt')
		})

		it('links home to the document at "/" where that is the configured front page', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'straenge-draft-front-page'))

			expect(graph.getFrontPage('wissensstadt').url).toBe('/')
			expect(graph.getHeader('wissensstadt/eine-seite').homeUrl).toBe('/')
		})
	})

	describe('Navigation', () => {
		it('orders children by meta.json, builds the tree and resolves breadcrumbs and previous/next, preferring the Short title', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'navigation-ordered'))

			expect(graph.navigation.id).toBe('wissensstadt')
			expect(graph.navigation.title).toBe('Start')
			expect(graph.navigation.children.map((child) => child.id)).toEqual([
				'wissensstadt/zweite',
				'wissensstadt/erste',
				'wissensstadt/dritte',
			])
			expect(graph.navigation.children.map((child) => child.title)).toEqual([
				'Zweite',
				'Erste',
				'Dritte Testseite',
			])

			expect(graph.getBreadcrumbs('wissensstadt/erste')).toEqual([
				{ id: 'wissensstadt', url: '/wissensstadt', title: 'Start' },
				{ id: 'wissensstadt/erste', url: '/wissensstadt/erste', title: 'Erste' },
			])

			expect(graph.getPrevious('wissensstadt/erste')).toEqual({
				id: 'wissensstadt/zweite',
				url: '/wissensstadt/zweite',
				title: 'Zweite',
			})
			expect(graph.getNext('wissensstadt/erste')).toEqual({
				id: 'wissensstadt/dritte',
				url: '/wissensstadt/dritte',
				title: 'Dritte Testseite',
			})
			expect(graph.getPrevious('wissensstadt/zweite')).toBeUndefined()
			expect(graph.getNext('wissensstadt/dritte')).toBeUndefined()
		})

		it('orders a nested folder by its meta.json, which lists full document IDs', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'navigation-nested'))

			expect(graph.getBreadcrumbs('wissensstadt/eltern/erstes')).toEqual([
				{ id: 'wissensstadt', url: '/wissensstadt', title: 'Start' },
				{ id: 'wissensstadt/eltern', url: '/wissensstadt/eltern', title: 'Eltern' },
				{
					id: 'wissensstadt/eltern/erstes',
					url: '/wissensstadt/eltern/erstes',
					title: 'Erstes Kind',
				},
			])
			expect(graph.getPrevious('wissensstadt/eltern/erstes')).toEqual({
				id: 'wissensstadt/eltern/zweites',
				url: '/wissensstadt/eltern/zweites',
				title: 'Zweites Kind',
			})
			expect(graph.getNext('wissensstadt/eltern/zweites')).toEqual({
				id: 'wissensstadt/eltern/erstes',
				url: '/wissensstadt/eltern/erstes',
				title: 'Erstes Kind',
			})
		})

		it('sorts a folder without meta.json by its natural key (title, for Seite)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'navigation-natural-order'))

			expect(graph.navigation.children.map((child) => child.title)).toEqual(['Apfel', 'Zeder'])
		})

		it('fails when meta.json lists an unknown ID, naming the file and the ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'navigation-unknown-id'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('wissensstadt', 'meta.json'))
				expect(validationError.field).toBe('wissensstadt/nichtvorhanden')
				expect(validationError.reason).toMatch(/unknown|no matching/i)
			}
		})

		it('fails when meta.json omits an actual child, naming the file and the ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'navigation-unlisted-child'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('wissensstadt', 'meta.json'))
				expect(validationError.field).toBe('wissensstadt/zweite')
				expect(validationError.reason).toMatch(/missing/i)
			}
		})
	})

	describe('Sitemap', () => {
		it("defaults a Seite's draft to false", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'valid'))

			expect(graph.getSeite('wissensstadt')?.draft).toBe(false)
		})

		it('lists the Navigation tree flattened, in order, leaving out a Draft but keeping its published children', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'sitemap-draft'))

			expect(flattenNavigation(graph.sitemap)).toEqual([
				{ id: 'wissensstadt', url: '/wissensstadt', title: 'Start' },
				{ id: 'wissensstadt/entwurf/kind', url: '/wissensstadt/entwurf/kind', title: 'Kind' },
				{
					id: 'wissensstadt/veroeffentlicht',
					url: '/wissensstadt/veroeffentlicht',
					title: 'Veröffentlicht',
				},
				// The fixture's mandatory Zentrum (#28): no Viertel here, so this is
				// the whole Stadt block.
				{ id: 'wissensstadt/stadt/zentrum', url: '/wissensstadt/stadt/zentrum', title: 'Zentrum' },
			])
		})

		it('lists every content type in its own area block, in the order each type documents', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'sitemap-all-types'))

			expect(flattenNavigation(graph.sitemap).map((item) => item.id)).toEqual([
				'wissensstadt',
				'wissensstadt/stadt/zentrum',
				'wissensstadt/stadt/ein-viertel',
				'wissensstadt/bibliothek/aufsaetze/ein-aufsatz',
				'wissensstadt/bibliothek/dossiers/ein-dossier',
				'wissensstadt/bibliothek/mosaik-bausteine/ein-baustein',
				'wissensstadt/leitthema/ein-kapitel',
				'wissensstadt/leitthema/ein-kapitel/ein-abschnitt',
				'wissensstadt/themen/ein-thema',
				'wissensstadt/rundgaenge/ein-rundgang',
				'wissensstadt/rundgaenge/ein-rundgang/eine-station',
				'wissensstadt/chronik/ein-ereignis',
			])
		})

		it('fails when the Sitemap Seite has no tagline, its Seitenkopf kicker (issue #136), naming the file and the field', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'sitemap-seite-no-tagline'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe('sitemap/index.mdx')
				expect(validationError.field).toBe('tagline')
				expect(validationError.reason).toMatch(/tagline/i)
			}
		})
	})

	describe('Drafts', () => {
		it('renders a Draft like any Seite in dev, but hides it (and reparents its children) everywhere else', () => {
			const dev = buildContentGraph(path.join(fixturesDir, 'sitemap-draft'), {
				development: true,
			})
			const production = buildContentGraph(path.join(fixturesDir, 'sitemap-draft'))

			expect(dev.getSeite('wissensstadt/entwurf')).toBeDefined()
			expect(dev.seiten.map((seite) => seite.id)).toContain('wissensstadt/entwurf')
			expect(dev.navigation.children.map((child) => child.id)).toEqual([
				'wissensstadt/entwurf',
				'wissensstadt/veroeffentlicht',
			])

			expect(production.getSeite('wissensstadt/entwurf')).toBeUndefined()
			expect(production.seiten.map((seite) => seite.id)).not.toContain('wissensstadt/entwurf')
			expect(production.navigation.children.map((child) => child.id)).toEqual([
				'wissensstadt/entwurf/kind',
				'wissensstadt/veroeffentlicht',
			])
		})

		it('omits a Draft ancestor from breadcrumbs in production, but keeps it in dev', () => {
			const dev = buildContentGraph(path.join(fixturesDir, 'sitemap-draft'), {
				development: true,
			})
			const production = buildContentGraph(path.join(fixturesDir, 'sitemap-draft'))

			expect(dev.getBreadcrumbs('wissensstadt/entwurf/kind').map((link) => link.id)).toEqual([
				'wissensstadt',
				'wissensstadt/entwurf',
				'wissensstadt/entwurf/kind',
			])
			expect(production.getBreadcrumbs('wissensstadt/entwurf/kind').map((link) => link.id)).toEqual(
				['wissensstadt', 'wissensstadt/entwurf/kind'],
			)
		})

		it('links previous/next across a hidden Draft parent in production, matching the reparented tree', () => {
			const dev = buildContentGraph(path.join(fixturesDir, 'sitemap-draft'), {
				development: true,
			})
			const production = buildContentGraph(path.join(fixturesDir, 'sitemap-draft'))

			expect(dev.getNext('wissensstadt/entwurf')?.id).toBe('wissensstadt/veroeffentlicht')
			expect(dev.getNext('wissensstadt/entwurf/kind')).toBeUndefined()

			expect(production.getNext('wissensstadt/entwurf/kind')?.id).toBe(
				'wissensstadt/veroeffentlicht',
			)
			expect(production.getPrevious('wissensstadt/veroeffentlicht')?.id).toBe(
				'wissensstadt/entwurf/kind',
			)
			expect(production.getPrevious('wissensstadt/entwurf/kind')).toBeUndefined()
		})

		it('fails a Draft with invalid frontmatter the same way any Seite does', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'draft-invalid'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('wissensstadt', 'entwurf', 'index.mdx'))
				expect(validationError.field).toBe('description')
				expect(validationError.reason).toMatch(/string/i)
			}
		})

		it('still fails a Draft with invalid frontmatter in dev — being unpublished never skips validation', () => {
			expect(() =>
				buildContentGraph(path.join(fixturesDir, 'draft-invalid'), { development: true }),
			).toThrow(ContentValidationError)
		})

		it('fails a Menu entry referencing a Draft in production, naming the Menu file and the Draft', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'menu-draft'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('menus', 'header-wissensstadt.json'))
				expect(validationError.field).toBe('wissensstadt/entwurf')
				expect(validationError.reason).toContain(path.join('wissensstadt', 'entwurf', 'index.mdx'))
			}
		})

		it('resolves the same Menu entry in dev, the one restriction development lifts', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'menu-draft'), {
				development: true,
			})

			expect(graph.getMenu('header-wissensstadt')).toEqual([
				{ url: '/wissensstadt/entwurf', label: 'Entwurf' },
			])
		})
	})

	describe('site data', () => {
		it('reads the site name, the tagline and front page of each Strang, base URL, repository and copyright from site.json', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'valid'))

			expect(graph.site).toEqual({
				name: 'Testname',
				straenge: {
					wissensstadt: { tagline: 'Test-Tagline', frontPageId: 'wissensstadt' },
					'atelier-fuer-innovationen': { tagline: 'Atelier-Tagline' },
				},
				baseUrl: 'https://example.com',
				repository: 'https://github.com/example/example',
				copyright: '© Test',
			})
		})
	})

	describe('Menus', () => {
		it("resolves a content entry's label from the target's Short title, falling back to its title, and keeps an external entry's own label", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'menu-valid'))

			expect(graph.getMenu('header-wissensstadt')).toEqual([
				{ url: '/wissensstadt/mit-kurztitel', label: 'Kurz' },
				{ url: '/wissensstadt/ohne-kurztitel', label: 'Testseite ohne Kurztitel' },
				{ url: 'https://extern.example.com', label: 'Extern' },
			])
		})

		it('returns an empty list for a Menu with no file', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'menu-valid'))

			expect(graph.getMenu('footer-legal')).toEqual([])
		})

		it('fails when a Menu lists an unknown ID, naming the Menu file and the ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'menu-unknown-id'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('menus', 'header-wissensstadt.json'))
				expect(validationError.field).toBe('nichtvorhanden')
				expect(validationError.reason).toMatch(/unknown|no matching/i)
			}
		})

		it('fails when a Menu groups its entries', () => {
			expect.assertions(3)

			try {
				buildContentGraph(path.join(fixturesDir, 'menu-grouped'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('menus', 'header-wissensstadt.json'))
				expect(validationError.field).toBe('(menu)')
			}
		})
	})

	describe('Viertel and Zentrum', () => {
		it('numbers the Viertel by their position in wissensstadt/stadt/meta.json, ignoring any frontmatter number', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'stadt-valid'))

			expect(graph.viertel.map((viertel) => viertel.id)).toEqual([
				'wissensstadt/stadt/erste-viertel',
				'wissensstadt/stadt/zweite-viertel',
			])
			expect(graph.viertel.map((viertel) => viertel.number)).toEqual([1, 2])
			// erste-viertel's frontmatter sets `number: 99`; its real number still
			// comes from its position (1), proving frontmatter can't set it.
			expect(graph.getViertel('wissensstadt/stadt/erste-viertel')?.number).toBe(1)
		})

		it('reads the Leitsatz and Steckbrief from structured frontmatter fields', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'stadt-valid'))

			const viertel = graph.getViertel('wissensstadt/stadt/erste-viertel')
			expect(viertel?.leitsatz).toBe('Platzhalter-Leitsatz.')
			expect(viertel?.steckbrief).toEqual({
				prozessansatz: 'Platzhalter-Prozessansatz.',
				bauform: 'Platzhalter-Bauform.',
				prozessdokument: 'Platzhalter-Prozessdokument.',
				imStadtzentrum: 'Platzhalter.',
			})
		})

		it('accepts an optional Untertitel, independent of its Hinweis', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'stadt-valid'))

			expect(graph.getViertel('wissensstadt/stadt/erste-viertel')?.untertitel).toBe(
				'Platzhalter-Untertitel.',
			)
			// zweite-viertel sets neither; both stay optional.
			expect(graph.getViertel('wissensstadt/stadt/zweite-viertel')?.untertitel).toBeUndefined()
		})

		it("resolves a Viertel's Hinweis to the target's Short title, falling back to its title, and its URL", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'stadt-valid'))

			expect(graph.getViertel('wissensstadt/stadt/erste-viertel')?.hinweis).toEqual({
				shortTitle: 'Idee',
				url: '/wissensstadt/idee',
			})
			// zweite-viertel sets no hinweisId; it stays undefined rather than
			// resolving to something.
			expect(graph.getViertel('wissensstadt/stadt/zweite-viertel')?.hinweis).toBeUndefined()
		})

		it('resolves the same Hinweis on graph.viertel, not only on getViertel (issue #95)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'stadt-valid'))

			expect(
				graph.viertel.find((item) => item.id === 'wissensstadt/stadt/erste-viertel')?.hinweis,
			).toEqual({
				shortTitle: 'Idee',
				url: '/wissensstadt/idee',
			})
		})

		it('loads the Zentrum as its own type, not a Viertel and with no number', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'stadt-valid'))

			expect(graph.zentrum?.id).toBe('wissensstadt/stadt/zentrum')
			expect(graph.zentrum?.url).toBe('/wissensstadt/stadt/zentrum')
			expect(graph.zentrum?.title).toBe('Zentrum')
			expect(graph.zentrum).not.toHaveProperty('number')
		})

		it('tags every Viertel and the Zentrum with their own kind discriminant (issue #140)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'stadt-valid'))

			expect(graph.getViertel('wissensstadt/stadt/erste-viertel')?.kind).toBe('viertel')
			expect(graph.zentrum?.kind).toBe('zentrum')
		})

		it('getOrt resolves a Viertel or the Zentrum by id, undefined for anything else (issue #140)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'stadt-valid'))

			expect(graph.getOrt('wissensstadt/stadt/erste-viertel')).toBe(
				graph.getViertel('wissensstadt/stadt/erste-viertel'),
			)
			expect(graph.getOrt(graph.zentrum?.id ?? '')).toBe(graph.zentrum)
			expect(graph.getOrt('unbekannt')).toBeUndefined()
		})

		it("carries the Zentrum's own Steckbrief, without a Viertel's imStadtzentrum (issue #237)", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'zentrum-steckbrief'))

			expect(graph.zentrum?.steckbrief).toEqual({
				prozessansatz: 'Testansatz.',
				bauform: 'Testbauform.',
				prozessdokument: 'Testdokument.',
			})
			// The plain fixture's Zentrum sets none; the field stays optional.
			expect(
				buildContentGraph(path.join(fixturesDir, 'stadt-valid')).zentrum?.steckbrief,
			).toBeUndefined()
		})

		it('still loads the Stadt landing Seite itself as a plain Seite', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'stadt-valid'))

			const stadt = graph.getSeite('wissensstadt/stadt')
			expect(stadt?.url).toBe('/wissensstadt/stadt')
			expect(stadt?.shortTitle).toBe('Stadtplan')
		})

		it('fails when the Viertel order file lists an unknown ID, naming the file and the ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'stadt-order-unknown-id'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('wissensstadt', 'stadt', 'meta.json'))
				expect(validationError.field).toBe('wissensstadt/stadt/nichtvorhanden')
				expect(validationError.reason).toMatch(/no matching/i)
			}
		})

		it('fails when the Viertel order file omits an actual Viertel, naming the file and the ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'stadt-order-missing-child'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('wissensstadt', 'stadt', 'meta.json'))
				expect(validationError.field).toBe('wissensstadt/stadt/erste-viertel')
				expect(validationError.reason).toMatch(/missing/i)
			}
		})

		it("fails when a Viertel's Hinweis references an unknown ID, naming the file, field and ID", () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'hinweis-unknown-id'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'stadt', 'erste-viertel', 'index.mdx'),
				)
				expect(validationError.field).toBe('hinweisId')
				expect(validationError.reason).toContain('nichtvorhanden')
			}
		})

		it("fails when a published Viertel's Hinweis references a Draft, naming both files", () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'hinweis-draft'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'stadt', 'erste-viertel', 'index.mdx'),
				)
				expect(validationError.field).toBe('hinweisId')
				expect(validationError.reason).toContain(path.join('wissensstadt', 'entwurf', 'index.mdx'))
			}
		})
	})

	describe('Aufsatz', () => {
		it('resolves an Aufsatz to its ID, URL and Viertel reference', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'aufsatz-valid'))

			expect(graph.aufsaetze.map((aufsatz) => aufsatz.id)).toEqual([
				'wissensstadt/bibliothek/aufsaetze/erster-aufsatz',
				'wissensstadt/bibliothek/aufsaetze/zweiter-aufsatz',
			])

			const erster = graph.getAufsatz('wissensstadt/bibliothek/aufsaetze/erster-aufsatz')
			expect(erster?.url).toBe('/wissensstadt/bibliothek/erster-aufsatz')
			expect(erster?.title).toBe('Erster Aufsatz')
			expect(erster?.viertelId).toBe('wissensstadt/stadt/erste-viertel')
		})

		it('walks every Aufsatz as a previous/next sequence, in loader order (issue #183: the Ortsleiste\'s "Vorheriger/Nächster Aufsatz" buttons)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'aufsatz-valid'))

			expect(graph.getNext('wissensstadt/bibliothek/aufsaetze/erster-aufsatz')?.id).toBe(
				'wissensstadt/bibliothek/aufsaetze/zweiter-aufsatz',
			)
			expect(graph.getPrevious('wissensstadt/bibliothek/aufsaetze/zweiter-aufsatz')?.id).toBe(
				'wissensstadt/bibliothek/aufsaetze/erster-aufsatz',
			)
			expect(graph.getPrevious('wissensstadt/bibliothek/aufsaetze/erster-aufsatz')).toBeUndefined()
			expect(graph.getNext('wissensstadt/bibliothek/aufsaetze/zweiter-aufsatz')).toBeUndefined()
		})

		it('computes the reading time from the body word count', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'aufsatz-valid'))

			// erster-aufsatz's body is 201 words; at 200 words/minute that rounds
			// up to 2 minutes, proving it's computed, not a fixed value.
			expect(
				graph.getAufsatz('wissensstadt/bibliothek/aufsaetze/erster-aufsatz')?.readingTimeMinutes,
			).toBe(2)
			// zweiter-aufsatz's body is a few words; reading time floors at 1.
			expect(
				graph.getAufsatz('wissensstadt/bibliothek/aufsaetze/zweiter-aufsatz')?.readingTimeMinutes,
			).toBe(1)
		})

		it('extracts the "Inhalt" table of contents from the body\'s H2 headings, in order, disambiguating a repeated title (issue #183)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'aufsatz-toc'))

			expect(graph.getAufsatz('wissensstadt/bibliothek/aufsaetze/mit-abschnitten')?.toc).toEqual([
				{ id: 'erster-abschnitt', title: 'Erster Abschnitt' },
				{ id: 'zweiter-abschnitt', title: 'Zweiter Abschnitt' },
				{ id: 'erster-abschnitt-2', title: 'Erster Abschnitt' },
			])
		})

		it('has an empty table of contents when the body sets no H2 heading (issue #183)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'aufsatz-toc'))

			expect(graph.getAufsatz('wissensstadt/bibliothek/aufsaetze/ohne-abschnitte')?.toc).toEqual([])
		})

		it("derives each Viertel's related Aufsätze from the references, never from the Viertel itself", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'aufsatz-valid'))

			expect(
				graph
					.getAufsaetzeByViertel('wissensstadt/stadt/erste-viertel')
					.map((aufsatz) => aufsatz.id),
			).toEqual(['wissensstadt/bibliothek/aufsaetze/erster-aufsatz'])
			expect(
				graph
					.getAufsaetzeByViertel('wissensstadt/stadt/zweite-viertel')
					.map((aufsatz) => aufsatz.id),
			).toEqual(['wissensstadt/bibliothek/aufsaetze/zweiter-aufsatz'])
			expect(graph.getViertel('wissensstadt/stadt/erste-viertel')).not.toHaveProperty('aufsaetze')
		})

		it('fails when an Aufsatz references a missing Viertel, naming the file, field and ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'aufsatz-missing-viertel'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'bibliothek', 'aufsaetze', 'verwaister-aufsatz', 'index.mdx'),
				)
				expect(validationError.field).toBe('viertelId')
				expect(validationError.reason).toContain('wissensstadt/stadt/nichtvorhanden')
			}
		})

		describe('with a Werk (issue #322)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'aufsatz-werk-valid'))
			const aufsaetze = 'wissensstadt/bibliothek/aufsaetze'

			it('belongs to a Werk instead of a Viertel, or to both', () => {
				expect(
					graph
						.getAufsaetzeByWerk('atelier-fuer-innovationen/ein-werk')
						.map(({ id, viertelId }) => [id, viertelId]),
				).toEqual([
					[`${aufsaetze}/nur-werk`, undefined],
					[`${aufsaetze}/viertel-und-werk`, 'wissensstadt/stadt/ein-viertel'],
				])
				expect(graph.getAufsaetzeByWerk('atelier-fuer-innovationen/ohne-texte')).toEqual([])
			})

			it('is in the Bibliothek and at its address there', () => {
				expect(graph.bibliothekEintraege.map(({ document }) => document.url)).toContain(
					'/wissensstadt/bibliothek/nur-werk',
				)
			})

			it('carries its date as written and its length in words', () => {
				expect(graph.getAufsatz(`${aufsaetze}/nur-werk`)).toMatchObject({
					stand: 'Rede vom 1. Mai 1990',
					wordCount: 3,
				})
			})
		})

		it.each([
			['aufsatz-without-viertel-or-werk', 'ohne-ort', 'viertelId', 'a Werk (werkId)'],
			[
				'aufsatz-missing-werk',
				'verwaister-aufsatz',
				'werkId',
				'atelier-fuer-innovationen/nichtvorhanden',
			],
			[
				'draft-ref-werk',
				'publiziert',
				'werkId',
				path.join('atelier-fuer-innovationen', 'entwurf', 'index.mdx'),
			],
		])('fails for %s, naming file, field and reason', (fixture, slug, field, reason) => {
			let caught: unknown
			try {
				buildContentGraph(path.join(fixturesDir, fixture))
			} catch (error) {
				caught = error
			}
			expect(caught).toBeInstanceOf(ContentValidationError)
			expect(caught).toMatchObject({
				file: path.join('wissensstadt', 'bibliothek', 'aufsaetze', slug, 'index.mdx'),
				field,
				reason: expect.stringContaining(reason),
			})
		})

		it('resolves autor, jahr, originalUrl and englischeFassungId, all optional (issue #190)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-valid'))

			const aufsatz = graph.getAufsatz('wissensstadt/bibliothek/aufsaetze/ein-aufsatz')
			expect(aufsatz?.autor).toBe('Platzhalter-Autor')
			expect(aufsatz?.jahr).toBe(1930)
			expect(aufsatz?.originalUrl).toBe('https://example.com/original')
			expect(aufsatz?.englischeFassungId).toBe(
				'wissensstadt/bibliothek/aufsaetze/englische-fassung',
			)

			const englischeFassung = graph.getAufsatz(
				'wissensstadt/bibliothek/aufsaetze/englische-fassung',
			)
			expect(englischeFassung?.autor).toBeUndefined()
		})

		it('fails when englischeFassungId references a missing Aufsatz, naming the file, field and ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'aufsatz-missing-englische-fassung'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'bibliothek', 'aufsaetze', 'ein-aufsatz', 'index.mdx'),
				)
				expect(validationError.field).toBe('englischeFassungId')
				expect(validationError.reason).toContain(
					'wissensstadt/bibliothek/aufsaetze/nicht-vorhanden',
				)
			}
		})
	})

	describe('Dossier, Mosaik-Baustein and Ereignis (issue #190)', () => {
		it("resolves a Dossier's ereignisId and computes its Umfang line from inhalt", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-valid'))

			const dossier = graph.getDossier('wissensstadt/bibliothek/dossiers/ein-dossier')
			expect(dossier?.url).toBe('/wissensstadt/bibliothek/ein-dossier')
			expect(dossier?.ereignisId).toBe('wissensstadt/chronik/ein-ereignis')
			expect(dossier?.umfang).toBe('2 Originalseite · 1 Presseartikel · ca. 20 Min.')
			expect(dossier?.number).toBe(1)
		})

		it('fails when a Dossier names a missing Ereignis in ereignisId, naming the file, field and ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'dossier-missing-ereignis'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'bibliothek', 'dossiers', 'ein-dossier', 'index.mdx'),
				)
				expect(validationError.field).toBe('ereignisId')
				expect(validationError.reason).toContain('wissensstadt/chronik/nicht-vorhanden')
			}
		})

		it("derives a Mosaik-Baustein's label and Viertel from its Abschnitte", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'mosaik-baustein-label'))

			const baustein = graph.getMosaikBaustein(
				'wissensstadt/bibliothek/mosaik-bausteine/ein-baustein',
			)
			expect(baustein?.url).toBe('/wissensstadt/bibliothek/ein-baustein')
			expect(baustein?.label).toBe('4_3')
			expect(baustein?.viertelId).toBe('wissensstadt/stadt/viertes-viertel')
		})

		it('fails when a Mosaik-Baustein names a missing Abschnitt, naming the file, field and ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'mosaik-baustein-missing-abschnitt'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'bibliothek', 'mosaik-bausteine', 'ein-baustein', 'index.mdx'),
				)
				expect(validationError.field).toBe('abschnittIds')
				expect(validationError.reason).toContain(
					'wissensstadt/leitthema/ein-kapitel/nicht-vorhanden',
				)
			}
		})

		it('resolves an Ereignis to its own page under /wissensstadt/chronik/{slug}', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-valid'))

			const ereignis = graph.getEreignis('wissensstadt/chronik/ein-ereignis')
			expect(ereignis?.url).toBe('/wissensstadt/chronik/ein-ereignis')
			expect(ereignis?.jahr).toBe(1848)
		})

		it('finds the Dossier whose ereignisId names an Ereignis (issue #186), undefined when none does', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-valid'))

			expect(graph.getDossierByEreignis('wissensstadt/chronik/ein-ereignis')?.id).toBe(
				'wissensstadt/bibliothek/dossiers/ein-dossier',
			)
			expect(graph.getDossierByEreignis('wissensstadt/chronik/ohne-dossier')).toBeUndefined()
		})

		it('finds a Viertel\'s Dossiers by viertelId and its Mosaik-Bausteine by their derived viertelId (issue #185, "Mehr aus dem Viertel")', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-valid'))

			expect(
				graph.getDossiersByViertel('wissensstadt/stadt/ein-viertel').map((dossier) => dossier.id),
			).toEqual(['wissensstadt/bibliothek/dossiers/ein-dossier'])
			expect(graph.getDossiersByViertel('wissensstadt/stadt/unbekannt')).toEqual([])

			expect(
				graph
					.getMosaikBausteineByViertel('wissensstadt/stadt/ein-viertel')
					.map((baustein) => baustein.id),
			).toEqual(['wissensstadt/bibliothek/mosaik-bausteine/ein-baustein'])
			expect(graph.getMosaikBausteineByViertel('wissensstadt/stadt/unbekannt')).toEqual([])
		})

		it('fails when two Bibliothek documents share a slug across types', () => {
			expect.assertions(2)

			try {
				buildContentGraph(path.join(fixturesDir, 'bibliothek-duplicate-slug'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.reason).toContain('/wissensstadt/bibliothek/ein-aufsatz')
			}
		})
	})

	describe('Dossier order from wissensstadt/bibliothek/dossiers/meta.json (issue #184)', () => {
		it('orders and numbers Dossiers by the optional meta.json, Drafts excluded without gaps', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'dossier-order-valid'))

			expect(graph.dossiers.map((dossier) => [dossier.id, dossier.number])).toEqual([
				['wissensstadt/bibliothek/dossiers/zweites-dossier', 1],
				['wissensstadt/bibliothek/dossiers/erstes-dossier', 2],
			])
		})

		it('walks every Dossier as a previous/next sequence in its resolved number order', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'dossier-order-valid'))

			expect(graph.getNext('wissensstadt/bibliothek/dossiers/zweites-dossier')?.id).toBe(
				'wissensstadt/bibliothek/dossiers/erstes-dossier',
			)
			expect(graph.getPrevious('wissensstadt/bibliothek/dossiers/erstes-dossier')?.id).toBe(
				'wissensstadt/bibliothek/dossiers/zweites-dossier',
			)
			expect(graph.getPrevious('wissensstadt/bibliothek/dossiers/zweites-dossier')).toBeUndefined()
			expect(graph.getNext('wissensstadt/bibliothek/dossiers/erstes-dossier')).toBeUndefined()
		})

		it('falls back to the loader order, numbered from 1, when no meta.json exists', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-valid'))

			expect(graph.dossiers.map((dossier) => dossier.number)).toEqual([1])
		})

		it('fails when wissensstadt/bibliothek/dossiers/meta.json omits an actual Dossier, naming the file and the ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'dossier-order-missing-child'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'bibliothek', 'dossiers', 'meta.json'),
				)
				expect(validationError.field).toBe('wissensstadt/bibliothek/dossiers/zweites-dossier')
				expect(validationError.reason).toMatch(/missing/i)
			}
		})
	})

	describe('Dossier-Eintrag (issue #230)', () => {
		it('gives every Dossier-Eintrag its own URL, number and body, computing the Umfang from them', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-valid'))

			const dossier = graph.getDossier('wissensstadt/bibliothek/dossiers/ein-dossier')
			expect(dossier?.inhalt.map((eintrag) => [eintrag.id, eintrag.url, eintrag.number])).toEqual([
				[
					'wissensstadt/bibliothek/dossiers/ein-dossier/erste-seite',
					'/wissensstadt/bibliothek/ein-dossier/1',
					1,
				],
				[
					'wissensstadt/bibliothek/dossiers/ein-dossier/presseartikel',
					'/wissensstadt/bibliothek/ein-dossier/2',
					2,
				],
				[
					'wissensstadt/bibliothek/dossiers/ein-dossier/zweite-seite',
					'/wissensstadt/bibliothek/ein-dossier/3',
					3,
				],
			])
			expect(dossier?.inhalt.every((eintrag) => eintrag.dossierId === dossier.id)).toBe(true)

			const eintrag = graph.getDossierEintrag(
				'wissensstadt/bibliothek/dossiers/ein-dossier/presseartikel',
			)
			expect(eintrag?.body).toContain('Testinhalt.')
			expect(eintrag?.quelle).toBe('Beispielzeitung')
			expect(eintrag?.minuten).toBe(10)
			expect(
				graph.getDossierEintraegeByDossier('wissensstadt/bibliothek/dossiers/ein-dossier'),
			).toEqual(dossier?.inhalt)
		})

		it('builds a Dossier with no Dossier-Eintrag at all, Umfang empty', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'dossier-order-valid'))

			const dossier = graph.getDossier('wissensstadt/bibliothek/dossiers/erstes-dossier')
			expect(dossier?.inhalt).toEqual([])
			expect(dossier?.umfang).toBe('')
			expect(
				graph.getDossierEintraegeByDossier('wissensstadt/bibliothek/dossiers/erstes-dossier'),
			).toEqual([])
		})

		it('orders and numbers Dossier-Einträge by the optional per-Dossier meta.json, Drafts excluded without gaps', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'dossier-eintrag-order-valid'))

			const eintraege = graph.getDossierEintraegeByDossier(
				'wissensstadt/bibliothek/dossiers/ein-dossier',
			)
			expect(eintraege.map((eintrag) => [eintrag.id, eintrag.number])).toEqual([
				['wissensstadt/bibliothek/dossiers/ein-dossier/zweiter', 1],
				['wissensstadt/bibliothek/dossiers/ein-dossier/erster', 2],
			])
		})

		it('walks previous/next within one Dossier, in its resolved meta.json order', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'dossier-eintrag-order-valid'))

			expect(graph.getNext('wissensstadt/bibliothek/dossiers/ein-dossier/zweiter')?.id).toBe(
				'wissensstadt/bibliothek/dossiers/ein-dossier/erster',
			)
			expect(graph.getPrevious('wissensstadt/bibliothek/dossiers/ein-dossier/erster')?.id).toBe(
				'wissensstadt/bibliothek/dossiers/ein-dossier/zweiter',
			)
			expect(
				graph.getPrevious('wissensstadt/bibliothek/dossiers/ein-dossier/zweiter'),
			).toBeUndefined()
			expect(graph.getNext('wissensstadt/bibliothek/dossiers/ein-dossier/erster')).toBeUndefined()
		})

		it("walks breadcrumbs from a Dossier-Eintrag up to its Dossier, not crossing into another Dossier's", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'dossier-eintrag-order-valid'))

			const breadcrumbs = graph.getBreadcrumbs(
				'wissensstadt/bibliothek/dossiers/ein-dossier/erster',
			)
			expect(breadcrumbs.map((link) => link.id)).toEqual([
				'wissensstadt',
				'wissensstadt/bibliothek/dossiers/ein-dossier',
				'wissensstadt/bibliothek/dossiers/ein-dossier/erster',
			])
		})

		it('falls back to the loader order, numbered from 1, when a Dossier sets no meta.json', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-valid'))

			expect(
				graph
					.getDossierEintraegeByDossier('wissensstadt/bibliothek/dossiers/ein-dossier')
					.map((eintrag) => eintrag.number),
			).toEqual([1, 2, 3])
		})

		it('fails when a Dossier-Eintrag order omits an actual child, naming the file and the ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'dossier-eintrag-order-missing-child'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'bibliothek', 'dossiers', 'ein-dossier', 'meta.json'),
				)
				expect(validationError.field).toBe('wissensstadt/bibliothek/dossiers/ein-dossier/zweiter')
				expect(validationError.reason).toMatch(/missing/i)
			}
		})

		it('fails a published Dossier-Eintrag inside a Draft Dossier, naming both files', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'draft-ref-dossier-eintrag'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join(
						'wissensstadt',
						'bibliothek',
						'dossiers',
						'entwurf-dossier',
						'ein-eintrag',
						'index.mdx',
					),
				)
				expect(validationError.field).toBe('(parent)')
				expect(validationError.reason).toContain(
					path.join('wissensstadt', 'bibliothek', 'dossiers', 'entwurf-dossier', 'index.mdx'),
				)
			}
		})
	})

	describe('Mosaik-Baustein order from wissensstadt/bibliothek/mosaik-bausteine/meta.json (issue #185)', () => {
		it('orders and numbers Mosaik-Bausteine by the optional meta.json, Drafts excluded without gaps, and walks the same order as previous/next', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'mosaik-baustein-order-valid'))

			expect(graph.mosaikBausteine.map((baustein) => [baustein.id, baustein.number])).toEqual([
				['wissensstadt/bibliothek/mosaik-bausteine/zweiter-baustein', 1],
				['wissensstadt/bibliothek/mosaik-bausteine/erster-baustein', 2],
			])

			expect(graph.getNext('wissensstadt/bibliothek/mosaik-bausteine/zweiter-baustein')?.id).toBe(
				'wissensstadt/bibliothek/mosaik-bausteine/erster-baustein',
			)
			expect(
				graph.getPrevious('wissensstadt/bibliothek/mosaik-bausteine/erster-baustein')?.id,
			).toBe('wissensstadt/bibliothek/mosaik-bausteine/zweiter-baustein')
			expect(
				graph.getPrevious('wissensstadt/bibliothek/mosaik-bausteine/zweiter-baustein'),
			).toBeUndefined()
			expect(
				graph.getNext('wissensstadt/bibliothek/mosaik-bausteine/erster-baustein'),
			).toBeUndefined()
		})

		it('falls back to the loader order, numbered from 1, when no meta.json exists', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'mosaik-baustein-label'))

			expect(graph.mosaikBausteine.map((baustein) => baustein.number)).toEqual([1])
		})

		it('fails when wissensstadt/bibliothek/mosaik-bausteine/meta.json omits an actual Mosaik-Baustein, naming the file and the ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'mosaik-baustein-order-missing-child'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'bibliothek', 'mosaik-bausteine', 'meta.json'),
				)
				expect(validationError.field).toBe(
					'wissensstadt/bibliothek/mosaik-bausteine/zweiter-baustein',
				)
				expect(validationError.reason).toMatch(/missing/i)
			}
		})
	})

	describe('Chronik (issue #190)', () => {
		it("validates a Chronik-Eintrag's dossierId reference", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'chronik-eintraege-valid'))

			expect(graph.getSeite('wissensstadt/chronik')?.eintraege).toEqual([
				{
					jahr: 1920,
					typ: 'Projekt',
					meta: 'Platzhalter-Meta.',
					titel: 'Erster Eintrag',
					text: 'Erster Eintrag.',
					dossierId: 'wissensstadt/bibliothek/dossiers/ein-dossier',
				},
				{
					jahr: 1990,
					typ: 'Presse',
					meta: 'Platzhalter-Meta.',
					titel: 'Zweiter Eintrag',
					text: 'Zweiter Eintrag.',
				},
			])
		})

		it('fails when a Chronik-Eintrag names a missing Dossier, naming the file, field and ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'chronik-eintrag-missing-dossier'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('wissensstadt', 'chronik', 'index.mdx'))
				expect(validationError.field).toBe('eintraege')
				expect(validationError.reason).toContain('wissensstadt/bibliothek/dossiers/nicht-vorhanden')
			}
		})

		it('merges Ereignisse and Chronik-Einträge into one timeline, sorted by jahr, an Ereignis before an Eintrag on a tied jahr', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'chronik-timeline-valid'))

			expect(graph.chronikTimeline).toEqual([
				{
					jahr: 1848,
					typ: 'Projekt',
					meta: 'Platzhalter-Meta.',
					title: 'Erster Eintrag',
					text: 'Erster Eintrag.',
				},
				{
					jahr: 1900,
					typ: 'Ausstellung',
					meta: 'Platzhalter-Zeitraum. · Platzhalter-Ort.',
					title: 'Ein Ereignis',
					text: 'Platzhalter für Tests.',
					action: { kind: 'ereignis', href: '/wissensstadt/chronik/ein-ereignis' },
				},
				{
					jahr: 1900,
					typ: 'Presse',
					meta: 'Platzhalter-Meta.',
					title: 'Gleichjähriger Eintrag',
					text: 'Gleichjähriger Eintrag.',
				},
				{
					jahr: 1990,
					typ: 'Presse',
					meta: 'Platzhalter-Meta.',
					title: 'Zweiter Eintrag',
					text: 'Zweiter Eintrag.',
				},
			])
		})

		it("leaves a Draft Chronik Seite's eintraege out of the timeline in production", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'chronik-timeline-draft-seite'))

			expect(graph.chronikTimeline).toEqual([
				{
					jahr: 1900,
					typ: 'Ausstellung',
					meta: 'Platzhalter-Zeitraum. · Platzhalter-Ort.',
					title: 'Ein Ereignis',
					text: 'Platzhalter für Tests.',
					action: { kind: 'ereignis', href: '/wissensstadt/chronik/ein-ereignis' },
				},
			])
		})

		it("includes a Draft Chronik Seite's eintraege in the timeline in development", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'chronik-timeline-draft-seite'), {
				development: true,
			})

			expect(graph.chronikTimeline).toEqual([
				{
					jahr: 1848,
					typ: 'Projekt',
					meta: 'Platzhalter-Meta.',
					title: 'Erster Eintrag',
					text: 'Erster Eintrag.',
				},
				{
					jahr: 1900,
					typ: 'Ausstellung',
					meta: 'Platzhalter-Zeitraum. · Platzhalter-Ort.',
					title: 'Ein Ereignis',
					text: 'Platzhalter für Tests.',
					action: { kind: 'ereignis', href: '/wissensstadt/chronik/ein-ereignis' },
				},
				{
					jahr: 1990,
					typ: 'Presse',
					meta: 'Platzhalter-Meta.',
					title: 'Zweiter Eintrag',
					text: 'Zweiter Eintrag.',
				},
			])
		})

		it("opens a Chronik-Eintrag's Dossier when its dossierId resolves (issue #187)", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'chronik-eintraege-valid'))

			const timeline = graph.chronikTimeline
			const ersterEintrag = timeline.find((item) => item.title === 'Erster Eintrag')
			const zweiterEintrag = timeline.find((item) => item.title === 'Zweiter Eintrag')

			expect(ersterEintrag?.action).toEqual({
				kind: 'dossier',
				href: graph.getDossier('wissensstadt/bibliothek/dossiers/ein-dossier')?.url,
			})
			expect(zweiterEintrag?.action).toBeUndefined()
		})
	})

	describe('Kapitel and Abschnitt', () => {
		it("derives a Kapitel's number and URL from its Viertel's number", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'leitthema-valid'))

			expect(graph.kapitel.map((kapitel) => kapitel.id)).toEqual([
				'wissensstadt/leitthema/erstes-kapitel',
				'wissensstadt/leitthema/zweites-kapitel',
			])

			const erstes = graph.getKapitel('wissensstadt/leitthema/erstes-kapitel')
			expect(erstes?.viertelId).toBe('wissensstadt/stadt/erste-viertel')
			expect(erstes?.number).toBe(1)
			expect(erstes?.url).toBe('/wissensstadt/stadt/erste-viertel/kapitel-1')

			const zweites = graph.getKapitelByViertel('wissensstadt/stadt/zweite-viertel')
			expect(zweites?.id).toBe('wissensstadt/leitthema/zweites-kapitel')
			expect(zweites?.number).toBe(2)
			expect(zweites?.url).toBe('/wissensstadt/stadt/zweite-viertel/kapitel-2')

			const kapitelViertel = zweites && graph.getViertelOfKapitel(zweites)
			expect(kapitelViertel?.id).toBe('wissensstadt/stadt/zweite-viertel')
		})

		it('accepts an optional Untertitel on a Kapitel and Leitsatz/Jahr on an Abschnitt', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'leitthema-valid'))

			expect(graph.getKapitel('wissensstadt/leitthema/erstes-kapitel')?.untertitel).toBe(
				'Platzhalter-Untertitel.',
			)
			expect(graph.getKapitel('wissensstadt/leitthema/zweites-kapitel')?.untertitel).toBeUndefined()

			const abschnitt = graph.getAbschnitt('wissensstadt/leitthema/erstes-kapitel/erster-abschnitt')
			expect(abschnitt?.leitsatz).toBe('Platzhalter-Leitsatz.')
			expect(abschnitt?.jahr).toBe(1996)
			expect(
				graph.getAbschnitt('wissensstadt/leitthema/erstes-kapitel/zweiter-abschnitt')?.leitsatz,
			).toBeUndefined()
		})

		it("changes a Kapitel's number when the Viertel order changes", () => {
			const valid = buildContentGraph(path.join(fixturesDir, 'leitthema-valid'))
			const reordered = buildContentGraph(path.join(fixturesDir, 'leitthema-reordered-viertel'))

			// erstes-kapitel references wissensstadt/stadt/erste-viertel in both fixtures; only
			// the Viertel order file differs (erste-viertel is 1st in leitthema-valid,
			// 2nd in leitthema-reordered-viertel).
			expect(valid.getKapitel('wissensstadt/leitthema/erstes-kapitel')?.number).toBe(1)
			expect(reordered.getKapitel('wissensstadt/leitthema/erstes-kapitel')?.number).toBe(2)
			expect(reordered.getKapitel('wissensstadt/leitthema/erstes-kapitel')?.url).toBe(
				'/wissensstadt/stadt/erste-viertel/kapitel-2',
			)
		})

		it('fails when a Kapitel references a missing Viertel, naming the file, field and ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'leitthema-missing-viertel'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'leitthema', 'verwaistes-kapitel', 'index.mdx'),
				)
				expect(validationError.field).toBe('viertelId')
				expect(validationError.reason).toContain('wissensstadt/stadt/nichtvorhanden')
			}
		})

		it('fails when a second Kapitel references a Viertel that already has one', () => {
			expect.assertions(3)

			try {
				buildContentGraph(path.join(fixturesDir, 'leitthema-duplicate-viertel'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.field).toBe('viertelId')
				expect(validationError.reason).toContain('wissensstadt/stadt/erste-viertel')
			}
		})

		it('numbers an Abschnitt as its Kapitel\'s number and its position, e.g. "1.2"', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'leitthema-valid'))

			const abschnitte = graph.getAbschnitteByKapitel('wissensstadt/leitthema/erstes-kapitel')
			expect(abschnitte.map((abschnitt) => abschnitt.id)).toEqual([
				'wissensstadt/leitthema/erstes-kapitel/erster-abschnitt',
				'wissensstadt/leitthema/erstes-kapitel/zweiter-abschnitt',
			])
			expect(abschnitte.map((abschnitt) => abschnitt.number)).toEqual(['1.1', '1.2'])
			expect(abschnitte.map((abschnitt) => abschnitt.url)).toEqual([
				'/wissensstadt/stadt/erste-viertel/kapitel-1/1',
				'/wissensstadt/stadt/erste-viertel/kapitel-1/2',
			])

			const zweitesKapitel = graph.getAbschnitteByKapitel('wissensstadt/leitthema/zweites-kapitel')
			expect(zweitesKapitel.map((abschnitt) => abschnitt.number)).toEqual(['2.1', '2.2'])
		})

		it('derives the Abschnitt count from the resolved list, never from a written field', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'leitthema-valid'))

			expect(graph.getAbschnitteByKapitel('wissensstadt/leitthema/erstes-kapitel')).toHaveLength(2)
			expect(graph.getKapitel('wissensstadt/leitthema/erstes-kapitel')).not.toHaveProperty(
				'abschnitte',
			)
		})

		it('crosses from the last Abschnitt of one Kapitel to the first of the next, in Kapitel number order', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'leitthema-valid'))

			expect(graph.getNext('wissensstadt/leitthema/erstes-kapitel/zweiter-abschnitt')).toEqual({
				id: 'wissensstadt/leitthema/zweites-kapitel/erster-abschnitt',
				url: '/wissensstadt/stadt/zweite-viertel/kapitel-2/1',
				title: 'Erster Abschnitt',
			})
			expect(graph.getPrevious('wissensstadt/leitthema/zweites-kapitel/erster-abschnitt')).toEqual({
				id: 'wissensstadt/leitthema/erstes-kapitel/zweiter-abschnitt',
				url: '/wissensstadt/stadt/erste-viertel/kapitel-1/2',
				title: 'Zweiter Abschnitt',
			})

			expect(
				graph.getPrevious('wissensstadt/leitthema/erstes-kapitel/erster-abschnitt'),
			).toBeUndefined()
			expect(
				graph.getNext('wissensstadt/leitthema/zweites-kapitel/zweiter-abschnitt'),
			).toBeUndefined()
		})

		it("fails when a Kapitel's Abschnitt order lists an unknown ID, naming the file and the ID", () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'leitthema-abschnitt-order-unknown-id'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'leitthema', 'erstes-kapitel', 'meta.json'),
				)
				expect(validationError.field).toBe('wissensstadt/leitthema/erstes-kapitel/nichtvorhanden')
				expect(validationError.reason).toMatch(/no matching/i)
			}
		})

		it("fails when a Kapitel's Abschnitt order omits an actual child, naming the file and the ID", () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'leitthema-abschnitt-order-missing-child'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'leitthema', 'erstes-kapitel', 'meta.json'),
				)
				expect(validationError.field).toBe(
					'wissensstadt/leitthema/erstes-kapitel/zweiter-abschnitt',
				)
				expect(validationError.reason).toMatch(/missing/i)
			}
		})
	})

	describe('Rundgang and Station', () => {
		it("numbers a Rundgang's Stationen from 0 when the first stands at the Zentrum", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-valid'))

			const stationen = graph.getStationenByRundgang('wissensstadt/rundgaenge/besuch-im-zentrum')
			expect(stationen.map((station) => station.id)).toEqual([
				'wissensstadt/rundgaenge/besuch-im-zentrum/station-zentrum',
				'wissensstadt/rundgaenge/besuch-im-zentrum/station-eins',
				'wissensstadt/rundgaenge/besuch-im-zentrum/station-zwei',
			])
			expect(stationen.map((station) => station.number)).toEqual([0, 1, 2])
			expect(stationen.map((station) => station.url)).toEqual([
				'/wissensstadt/rundgaenge/besuch-im-zentrum/0',
				'/wissensstadt/rundgaenge/besuch-im-zentrum/1',
				'/wissensstadt/rundgaenge/besuch-im-zentrum/2',
			])
		})

		it("numbers a Rundgang's Stationen from 1 when the first stands at a Viertel", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-valid'))

			const stationen = graph.getStationenByRundgang('wissensstadt/rundgaenge/ohne-zentrum')
			expect(stationen.map((station) => station.number)).toEqual([1, 2])
			expect(stationen.map((station) => station.url)).toEqual([
				'/wissensstadt/rundgaenge/ohne-zentrum/1',
				'/wissensstadt/rundgaenge/ohne-zentrum/2',
			])
		})

		it("derives a Rundgang's Stationen count and duration from its Stationen, never from a written field", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-valid'))

			const besuch = graph.getRundgang('wissensstadt/rundgaenge/besuch-im-zentrum')
			// station-zentrum and station-eins are short bodies (1 Min. each);
			// station-zwei's 201-word body rounds up to 2 Min. — 1 + 1 + 2 = 4,
			// proving the duration is a real sum, not stationenCount * 1.
			expect(besuch?.stationenCount).toBe(3)
			expect(besuch?.durationMinutes).toBe(4)
			expect(besuch).not.toHaveProperty('stationen')
		})

		it("derives a Rundgang's route from its Stationen's Orte, skipping a Station that stands at none", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-route-valid'))

			const gemischt = graph.getRundgang('wissensstadt/rundgaenge/gemischt')
			// station-a (Zentrum), station-b (no Ort), station-c (Erstes Viertel):
			// station-b contributes nothing, the other two keep their own order.
			expect(gemischt?.routeOrte).toEqual(['Zentrum', 'Erstes Viertel'])
		})

		it('derives an empty route for a Rundgang whose Stationen stand at no Ort at all', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-route-valid'))

			const ohneOrt = graph.getRundgang('wissensstadt/rundgaenge/ohne-ort')
			expect(ohneOrt?.routeOrte).toEqual([])
			expect(ohneOrt?.stationenCount).toBe(1)
		})

		it('derives the Stationen set at a Viertel or the Zentrum from the references, never from the Ort itself', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-valid'))

			expect(
				graph.getStationenByOrt('wissensstadt/stadt/zentrum').map((station) => station.id),
			).toEqual(['wissensstadt/rundgaenge/besuch-im-zentrum/station-zentrum'])
			expect(
				graph.getStationenByOrt('wissensstadt/stadt/erste-viertel').map((station) => station.id),
			).toEqual([
				'wissensstadt/rundgaenge/besuch-im-zentrum/station-eins',
				'wissensstadt/rundgaenge/ohne-zentrum/station-a',
			])
			expect(graph.getViertel('wissensstadt/stadt/erste-viertel')).not.toHaveProperty('stationen')
		})

		it('keeps previous/next within one Rundgang, never crossing into another', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-valid'))

			expect(graph.getNext('wissensstadt/rundgaenge/besuch-im-zentrum/station-zentrum')).toEqual({
				id: 'wissensstadt/rundgaenge/besuch-im-zentrum/station-eins',
				url: '/wissensstadt/rundgaenge/besuch-im-zentrum/1',
				title: 'Erste Station',
			})
			expect(
				graph.getPrevious('wissensstadt/rundgaenge/besuch-im-zentrum/station-zentrum'),
			).toBeUndefined()
			expect(
				graph.getNext('wissensstadt/rundgaenge/besuch-im-zentrum/station-zwei'),
			).toBeUndefined()

			// ohne-zentrum's first Station has no previous, even though
			// besuch-im-zentrum's own Stationen come right before it in the list.
			expect(graph.getPrevious('wissensstadt/rundgaenge/ohne-zentrum/station-a')).toBeUndefined()
		})

		it('fails when a Station references a missing Viertel, naming the file, field and ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'rundgang-missing-ort'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join(
						'wissensstadt',
						'rundgaenge',
						'verwaister-rundgang',
						'verwaiste-station',
						'index.mdx',
					),
				)
				expect(validationError.field).toBe('ortId')
				expect(validationError.reason).toContain('wissensstadt/stadt/nichtvorhanden')
			}
		})

		it("fails when a Rundgang's Station order lists an unknown ID, naming the file and the ID", () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'rundgang-station-order-unknown-id'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'rundgaenge', 'einziger-rundgang', 'meta.json'),
				)
				expect(validationError.field).toBe(
					'wissensstadt/rundgaenge/einziger-rundgang/nichtvorhanden',
				)
				expect(validationError.reason).toMatch(/no matching/i)
			}
		})

		it("fails when a Rundgang's Station order omits an actual child, naming the file and the ID", () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'rundgang-station-order-missing-child'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'rundgaenge', 'einziger-rundgang', 'meta.json'),
				)
				expect(validationError.field).toBe(
					'wissensstadt/rundgaenge/einziger-rundgang/zweite-station',
				)
				expect(validationError.reason).toMatch(/missing/i)
			}
		})

		it("fails when a Rundgang's Station order is empty, naming the file", () => {
			expect.assertions(3)

			try {
				buildContentGraph(path.join(fixturesDir, 'rundgang-no-station'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'rundgaenge', 'einziger-rundgang', 'meta.json'),
				)
				expect(validationError.reason).toMatch(/no station/i)
			}
		})

		it('builds a Station without an ortId, and passes leitsatz, kennzeichen and lage through unchanged (issue #116)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-optional-fields-valid'))

			const rundgang = graph.getRundgang('wissensstadt/rundgaenge/mit-allem')
			expect(rundgang?.leitsatz).toBe('Platzhalter-Leitsatz für den Rundgang.')
			expect(rundgang?.kennzeichen).toBe('Einstieg')
			expect(rundgang?.themaId).toBe('wissensstadt/themen/ein-thema')

			const stationen = graph.getStationenByRundgang('wissensstadt/rundgaenge/mit-allem')
			const mitOrt = stationen.find(
				(station) => station.id === 'wissensstadt/rundgaenge/mit-allem/mit-ort',
			)
			const ohneOrt = stationen.find(
				(station) => station.id === 'wissensstadt/rundgaenge/mit-allem/ohne-ort',
			)
			expect(mitOrt?.lage).toBe('Platzhalter-Lage für die Station.')
			expect(ohneOrt?.ortId).toBeUndefined()
			expect(ohneOrt?.lage).toBeUndefined()
		})

		it('fails when a Rundgang references a missing Thema, naming the file, field and ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'rundgang-thema-missing'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('wissensstadt', 'rundgaenge', 'r', 'index.mdx'))
				expect(validationError.field).toBe('themaId')
				expect(validationError.reason).toContain('wissensstadt/themen/nicht-vorhanden')
			}
		})

		it('fails when a Rundgang references a Draft Thema, naming both files', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'rundgang-thema-draft'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('wissensstadt', 'rundgaenge', 'r', 'index.mdx'))
				expect(validationError.field).toBe('themaId')
				expect(validationError.reason).toContain(
					path.join('wissensstadt', 'themen', 'entwurf', 'index.mdx'),
				)
			}
		})

		it('numbers a Rundgang by its 1-based position in wissensstadt/rundgaenge/meta.json', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-valid'))

			expect(graph.getRundgang('wissensstadt/rundgaenge/besuch-im-zentrum')?.number).toBe(1)
			expect(graph.getRundgang('wissensstadt/rundgaenge/ohne-zentrum')?.number).toBe(2)
		})

		it('derives "Station n von N" and the remaining time from the current Station on', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-valid'))

			// besuch-im-zentrum: Stationen 0–8… here 0–2, so "von" is 2 (the last
			// Station's own number); reading times 1 + 1 + 2 Min. (see the
			// stationenCount/durationMinutes test above), so the remaining time
			// sums the current and every following Station.
			const besuch = graph.getStationenByRundgang('wissensstadt/rundgaenge/besuch-im-zentrum')
			expect(besuch.map((station) => station.lastNumber)).toEqual([2, 2, 2])
			expect(besuch.map((station) => station.remainingMinutes)).toEqual([4, 3, 2])

			// ohne-zentrum: Stationen 1–2, "von" is 2; reading times 1 + 1 Min.
			const ohne = graph.getStationenByRundgang('wissensstadt/rundgaenge/ohne-zentrum')
			expect(ohne.map((station) => station.lastNumber)).toEqual([2, 2])
			expect(ohne.map((station) => station.remainingMinutes)).toEqual([2, 1])
		})
	})

	describe('Rundgang order (issue #116)', () => {
		it('fails when wissensstadt/rundgaenge/meta.json is missing, naming the file', () => {
			expect.assertions(3)

			try {
				buildContentGraph(path.join(fixturesDir, 'rundgaenge-order-missing-file'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('wissensstadt', 'rundgaenge', 'meta.json'))
				expect(validationError.reason).toMatch(/not found/i)
			}
		})

		it('fails when wissensstadt/rundgaenge/meta.json lists an unknown ID, naming the file and the ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'rundgaenge-order-unknown-id'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('wissensstadt', 'rundgaenge', 'meta.json'))
				expect(validationError.field).toBe('wissensstadt/rundgaenge/nicht-vorhanden')
				expect(validationError.reason).toMatch(/no matching/i)
			}
		})

		it('fails when wissensstadt/rundgaenge/meta.json lists an ID more than once, naming the file and the ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'rundgaenge-order-duplicate'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('wissensstadt', 'rundgaenge', 'meta.json'))
				expect(validationError.field).toBe('wissensstadt/rundgaenge/ein-rundgang')
				expect(validationError.reason).toMatch(/more than once/i)
			}
		})

		it('fails when wissensstadt/rundgaenge/meta.json omits an actual Rundgang, naming the file and the ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'rundgaenge-order-missing-child'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('wissensstadt', 'rundgaenge', 'meta.json'))
				expect(validationError.field).toBe('wissensstadt/rundgaenge/zweiter-rundgang')
				expect(validationError.reason).toMatch(/missing/i)
			}
		})

		it('numbers Rundgänge and links their previous/next by wissensstadt/rundgaenge/meta.json order, not file order', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-order-valid'))

			// The folder names read "erste" before "zweite", but the order file
			// lists "zweite" first — the resolved order follows it, not the names.
			expect(graph.getRundgang('wissensstadt/rundgaenge/zweite')?.number).toBe(1)
			expect(graph.getRundgang('wissensstadt/rundgaenge/erste')?.number).toBe(2)
			expect(graph.getNext('wissensstadt/rundgaenge/zweite')?.id).toBe(
				'wissensstadt/rundgaenge/erste',
			)
			expect(graph.getPrevious('wissensstadt/rundgaenge/erste')?.id).toBe(
				'wissensstadt/rundgaenge/zweite',
			)
		})
	})

	describe('Schauen Rundgang (issue #95)', () => {
		it('picks the first Rundgang, in rundgaenge order, with a Station at that Ort', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'schauen-rundgang-valid'))

			// mit-erstem has a Station in both rundgang-a and rundgang-b; the
			// earlier one in `rundgaenge` order wins.
			expect(graph.getSchauenRundgang('wissensstadt/stadt/mit-erstem')?.id).toBe(
				'wissensstadt/rundgaenge/rundgang-a',
			)
		})

		it('skips a Rundgang without a matching Station and picks the next one that has it', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'schauen-rundgang-valid'))

			// mit-zweitem has no Station in rundgang-a, only in rundgang-b.
			expect(graph.getSchauenRundgang('wissensstadt/stadt/mit-zweitem')?.id).toBe(
				'wissensstadt/rundgaenge/rundgang-b',
			)
		})

		it('is undefined for an Ort no Rundgang visits', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'schauen-rundgang-valid'))

			expect(graph.getSchauenRundgang('wissensstadt/stadt/ohne')).toBeUndefined()
		})

		it('follows wissensstadt/rundgaenge/meta.json order, not file order (issue #116)', () => {
			// Same fixture as schauen-rundgang-valid, except wissensstadt/rundgaenge/meta.json
			// lists rundgang-b before rundgang-a — the opposite of their folder
			// names' own order, which both this and schauen-rundgang-valid share.
			const graph = buildContentGraph(path.join(fixturesDir, 'schauen-rundgang-reordered'))

			expect(graph.getSchauenRundgang('wissensstadt/stadt/mit-erstem')?.id).toBe(
				'wissensstadt/rundgaenge/rundgang-b',
			)
		})
	})

	describe('Schauen Station (issue #97)', () => {
		it("resolves the Ort's own Station on its Schauen Rundgang", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'schauen-rundgang-valid'))

			expect(graph.getSchauenStation('wissensstadt/stadt/mit-erstem')?.id).toBe(
				'wissensstadt/rundgaenge/rundgang-a/station-erstem',
			)
		})

		it('is undefined for an Ort no Rundgang visits', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'schauen-rundgang-valid'))

			expect(graph.getSchauenStation('wissensstadt/stadt/ohne')).toBeUndefined()
		})
	})

	describe('Schauen Gangart lookup (issue #248)', () => {
		it("pairs the Ort's own Station with its Schauen Rundgang", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'schauen-rundgang-valid'))

			const gangart = graph.getSchauenGangart('wissensstadt/stadt/mit-erstem')
			expect(gangart?.station.id).toBe('wissensstadt/rundgaenge/rundgang-a/station-erstem')
			expect(gangart?.rundgang.id).toBe('wissensstadt/rundgaenge/rundgang-a')
		})

		it('is undefined for an Ort no Rundgang visits', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'schauen-rundgang-valid'))

			expect(graph.getSchauenGangart('wissensstadt/stadt/ohne')).toBeUndefined()
		})
	})

	describe('Start', () => {
		it('parses tagline, heading, intro and zitat, zitat with its optional zusatz (issue #129)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'start-optional-fields-valid'))

			const start = graph.getSeite('wissensstadt')
			expect(start?.tagline).toBe('Platzhalter-Tagline der Startseite.')
			expect(start?.heading).toBe('Platzhalter-Überschrift der Startseite.')
			expect(start?.intro).toBe('Platzhalter-Intro der Startseite.')
			expect(start?.zitat).toEqual({
				text: 'Ein Zitat für Tests.',
				quelle: 'Eine Testperson',
				zusatz: 'Eine Testrolle',
			})
		})

		it('parses zitat without its optional zusatz (issue #129)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'start-zitat-no-zusatz'))

			expect(graph.getSeite('wissensstadt')?.zitat).toEqual({
				text: 'Ein Zitat ohne Zusatz.',
				quelle: 'Eine Testperson',
			})
		})

		it('parses tagline, heading, intro and zitat as optional; existing content without them still builds (issue #129)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'valid'))

			const start = graph.getSeite('wissensstadt')
			expect(start?.tagline).toBeUndefined()
			expect(start?.heading).toBeUndefined()
			expect(start?.intro).toBeUndefined()
			expect(start?.zitat).toBeUndefined()
		})

		it("resolves bibliothekIds to the Bibliothek documents they reference, numbered as bibliothekEintraege's own entries (issue #192)", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'start-bibliothek-valid'))

			const start = graph.getSeite('wissensstadt')
			const aufsatz = graph.getAufsatz('wissensstadt/bibliothek/aufsaetze/ein-aufsatz')
			const dossier = graph.getDossier('wissensstadt/bibliothek/dossiers/ein-dossier')
			if (!aufsatz || !dossier) throw new Error('fixture missing a Bibliothek document')

			expect(start?.bibliothekIds).toEqual([
				'wissensstadt/bibliothek/aufsaetze/ein-aufsatz',
				'wissensstadt/bibliothek/dossiers/ein-dossier',
			])
			expect(start?.bibliothek).toEqual([
				{ nummer: 1, kind: 'aufsatz', document: aufsatz },
				{ nummer: 2, kind: 'dossier', document: dossier },
			])
		})

		it('accepts an empty bibliothekIds and resolves it to no Bibliothek entries (issue #192)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'start-bibliothek-empty'))

			const start = graph.getSeite('wissensstadt')
			expect(start?.bibliothekIds).toEqual([])
			expect(start?.bibliothek).toEqual([])
		})

		it('parses bibliothekIds as optional; existing content without it still builds (issue #192)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'valid'))

			const start = graph.getSeite('wissensstadt')
			expect(start?.bibliothekIds).toBeUndefined()
			expect(start?.bibliothek).toBeUndefined()
		})

		it('fails when the Startseite references a missing Bibliothek document in bibliothekIds, naming the file, field and ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'start-bibliothek-missing'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('wissensstadt', 'index.mdx'))
				expect(validationError.field).toBe('bibliothekIds')
				expect(validationError.reason).toContain(
					'wissensstadt/bibliothek/aufsaetze/nicht-vorhanden',
				)
			}
		})

		it('fails when the Startseite references a Draft Bibliothek document in bibliothekIds, naming both files', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'start-bibliothek-draft'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('wissensstadt', 'index.mdx'))
				expect(validationError.field).toBe('bibliothekIds')
				expect(validationError.reason).toContain(
					path.join('wissensstadt', 'bibliothek', 'aufsaetze', 'entwurf', 'index.mdx'),
				)
			}
		})

		it('fails when a Draft Startseite references a Draft Bibliothek document in bibliothekIds, not just a bare Error', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'start-bibliothek-draft-referrer'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('wissensstadt', 'index.mdx'))
				expect(validationError.field).toBe('bibliothekIds')
				expect(validationError.reason).toContain(
					path.join('wissensstadt', 'bibliothek', 'aufsaetze', 'entwurf', 'index.mdx'),
				)
			}
		})
	})

	describe('Thema', () => {
		it('resolves the Leitthema and a Themen-Ort to their ID and URL', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-valid'))

			expect(graph.themen.map((thema) => thema.id)).toEqual([
				'wissensstadt/themen/ein-themen-ort',
				'wissensstadt/themen/eine-welt-fuer-morgen',
			])

			const leitthema = graph.getThema('wissensstadt/themen/eine-welt-fuer-morgen')
			expect(leitthema?.url).toBe('/wissensstadt/themen/eine-welt-fuer-morgen')
			expect(leitthema?.kapitelId).toBeUndefined()

			const themenOrt = graph.getThema('wissensstadt/themen/ein-themen-ort')
			expect(themenOrt?.url).toBe('/wissensstadt/themen/ein-themen-ort')
			expect(themenOrt?.kapitelId).toBe('wissensstadt/leitthema/erstes-kapitel')
		})

		it("derives a Kapitel's Themen-Ort from the reference, never restated on the Kapitel itself", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-valid'))

			expect(
				graph.getThemenByKapitel('wissensstadt/leitthema/erstes-kapitel').map((thema) => thema.id),
			).toEqual(['wissensstadt/themen/ein-themen-ort'])
			expect(graph.getKapitel('wissensstadt/leitthema/erstes-kapitel')).not.toHaveProperty('themen')
		})

		it("exposes the Leitthema for a Viertel's Bild-Hero badge (issue #96) without a stored field on the Viertel or its Kapitel", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-valid'))

			expect(graph.leitthema?.id).toBe('wissensstadt/themen/eine-welt-fuer-morgen')

			const viertel = graph.getViertel('wissensstadt/stadt/erste-viertel')
			const kapitel = viertel && graph.getKapitelByViertel(viertel.id)
			expect(kapitel?.id).toBe('wissensstadt/leitthema/erstes-kapitel')
			expect(viertel).not.toHaveProperty('leitthema')
			expect(kapitel).not.toHaveProperty('leitthema')
		})

		it('fails when a Themen-Ort references a missing Kapitel, naming the file, field and ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'thema-missing-kapitel'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'themen', 'verwaister-themen-ort', 'index.mdx'),
				)
				expect(validationError.field).toBe('kapitelId')
				expect(validationError.reason).toContain('wissensstadt/leitthema/nichtvorhanden')
			}
		})

		it('fails when a Themen-Ort sets zitat, naming the file and field', () => {
			expect.assertions(3)

			try {
				buildContentGraph(path.join(fixturesDir, 'thema-zitat-on-themen-ort'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'themen', 'mein-themen-ort', 'index.mdx'),
				)
				expect(validationError.field).toBe('zitat')
			}
		})

		it('fails when the Leitthema sets weiterfuehrendIds, naming the file and field', () => {
			expect.assertions(3)

			try {
				buildContentGraph(path.join(fixturesDir, 'thema-weiterfuehrend-on-leitthema'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'themen', 'mein-leitthema', 'index.mdx'),
				)
				expect(validationError.field).toBe('weiterfuehrendIds')
			}
		})

		it('parses zitat without its optional zusatz (issue #124)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-zitat-no-zusatz'))

			expect(graph.getThema('wissensstadt/themen/mein-leitthema')?.zitat).toEqual({
				text: 'Ein Zitat ohne Zusatz.',
				quelle: 'Eine Testperson',
			})
		})

		it('parses leitsatz and zitat as optional; existing content without them still builds (issue #124)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-optional-fields-valid'))

			const leitthema = graph.getThema('wissensstadt/themen/eine-welt-fuer-morgen')
			expect(leitthema?.leitsatz).toBe('Platzhalter-Leitsatz des Leitthemas.')
			expect(leitthema?.zitat).toEqual({
				text: 'Ein Zitat für Tests.',
				quelle: 'Eine Testperson',
				zusatz: 'Eine Testrolle',
			})

			const anfang = graph.getThema('wissensstadt/themen/anfang-im-weg')
			expect(anfang?.leitsatz).toBeUndefined()
			expect(anfang?.zitat).toBeUndefined()
			expect(anfang?.weiterfuehrend).toBeUndefined()
		})

		it('parses teaser as optional; a Thema without one builds with teaser undefined (issue #149)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-optional-fields-valid'))

			expect(graph.getThema('wissensstadt/themen/eine-welt-fuer-morgen')?.teaser).toBe(
				'Platzhalter-Teaser des Leitthemas.',
			)
			expect(graph.getThema('wissensstadt/themen/anfang-im-weg')?.teaser).toBeUndefined()
		})

		it("translates a Thema's teaser (issue #149)", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'translation-thema-valid'), {
				locales: ['xx'],
			})

			expect(graph.getThema('wissensstadt/themen/eine-welt-fuer-morgen')?.teaser).toBe(
				'Platzhalter-Teaser.',
			)
			expect(graph.getThema('wissensstadt/themen/eine-welt-fuer-morgen', 'xx')?.teaser).toBe(
				'Translated teaser.',
			)
		})

		it("resolves weiterfuehrendIds to the target Aufsatz's label and description, and the URL from the graph (issue #124)", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-optional-fields-valid'))

			const themenOrt = graph.getThema('wissensstadt/themen/zuletzt-im-weg')
			expect(themenOrt?.weiterfuehrendIds).toEqual([
				'wissensstadt/bibliothek/aufsaetze/mein-aufsatz',
			])
			expect(themenOrt?.weiterfuehrend).toEqual([
				{
					label: 'Aufsatz',
					description: 'Die Beschreibung des Aufsatzes.',
					url: '/wissensstadt/bibliothek/mein-aufsatz',
				},
			])
		})

		it('accepts an empty weiterfuehrendIds and resolves it to no Aufsätze (issue #125)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-weiterfuehrend-empty'))

			const themenOrt = graph.getThema('wissensstadt/themen/mein-themen-ort')
			expect(themenOrt?.weiterfuehrendIds).toEqual([])
			expect(themenOrt?.weiterfuehrend).toEqual([])
		})

		it('fails when a Themen-Ort references a missing Aufsatz in weiterfuehrendIds, naming the file, field and ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'thema-weiterfuehrend-missing'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'themen', 'mein-themen-ort', 'index.mdx'),
				)
				expect(validationError.field).toBe('weiterfuehrendIds')
				expect(validationError.reason).toContain(
					'wissensstadt/bibliothek/aufsaetze/nicht-vorhanden',
				)
			}
		})

		it('fails when a Themen-Ort references a Draft Aufsatz in weiterfuehrendIds, naming both files', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'thema-weiterfuehrend-draft'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'themen', 'mein-themen-ort', 'index.mdx'),
				)
				expect(validationError.field).toBe('weiterfuehrendIds')
				expect(validationError.reason).toContain(
					path.join('wissensstadt', 'bibliothek', 'aufsaetze', 'entwurf', 'index.mdx'),
				)
			}
		})

		it("derives a Themen-Ort's Viertel and branch Kapitel, number included, from kapitelId alone (issue #124)", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-optional-fields-valid'))

			const themenOrt = graph.getThema('wissensstadt/themen/zuletzt-im-weg')
			const kapitel = themenOrt?.kapitelId ? graph.getKapitel(themenOrt.kapitelId) : undefined
			expect(kapitel?.id).toBe('wissensstadt/leitthema/erstes-kapitel')
			expect(kapitel?.number).toBe(1)

			const viertel = kapitel && graph.getViertel(kapitel.viertelId)
			expect(viertel?.id).toBe('wissensstadt/stadt/erste-viertel')
			expect(themenOrt).not.toHaveProperty('viertel')
			expect(themenOrt).not.toHaveProperty('kapitelNumber')
		})

		it('orders Themen for the Ortsleiste as the Leitthema, then Themen-Orte by branch Kapitel number, no wrap-around, exposed as previous/next (issue #124)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-optional-fields-valid'))

			expect(graph.getPrevious('wissensstadt/themen/eine-welt-fuer-morgen')).toBeUndefined()
			expect(graph.getNext('wissensstadt/themen/eine-welt-fuer-morgen')?.id).toBe(
				'wissensstadt/themen/zuletzt-im-weg',
			)

			expect(graph.getPrevious('wissensstadt/themen/zuletzt-im-weg')?.id).toBe(
				'wissensstadt/themen/eine-welt-fuer-morgen',
			)
			expect(graph.getNext('wissensstadt/themen/zuletzt-im-weg')?.id).toBe(
				'wissensstadt/themen/anfang-im-weg',
			)

			expect(graph.getPrevious('wissensstadt/themen/anfang-im-weg')?.id).toBe(
				'wissensstadt/themen/zuletzt-im-weg',
			)
			expect(graph.getNext('wissensstadt/themen/anfang-im-weg')).toBeUndefined()

			expect(graph.themenOrte.map((thema) => thema.id)).toEqual([
				'wissensstadt/themen/zuletzt-im-weg',
				'wissensstadt/themen/anfang-im-weg',
			])

			// graph.themen itself keeps the folders' own read order (issue #82),
			// unaffected by the Ortsleiste order above.
			expect(graph.themen.map((thema) => thema.id)).toEqual([
				'wissensstadt/themen/anfang-im-weg',
				'wissensstadt/themen/eine-welt-fuer-morgen',
				'wissensstadt/themen/zuletzt-im-weg',
			])
		})
	})

	describe('Lesen Gangart lookup (issue #248)', () => {
		it("pairs a Viertel's own Kapitel with the Leitthema", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-valid'))

			const gangart = graph.getLesenGangart('wissensstadt/stadt/erste-viertel')
			expect(gangart?.kapitel.id).toBe('wissensstadt/leitthema/erstes-kapitel')
			expect(gangart?.leitthema.id).toBe('wissensstadt/themen/eine-welt-fuer-morgen')
		})

		it('is undefined for an Ort with no Kapitel of its own', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-valid'))

			expect(graph.getLesenGangart('wissensstadt/stadt/zentrum')).toBeUndefined()
		})

		it('is undefined while the graph has no Leitthema, even with a Kapitel', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'leitthema-valid'))

			expect(graph.leitthema).toBeUndefined()
			expect(graph.getLesenGangart('wissensstadt/stadt/erste-viertel')).toBeUndefined()
		})
	})

	describe('Body (issue #35)', () => {
		it('resolves a <ViertelTeaser id> and a relative image against the content graph', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'body-valid'))

			expect(graph.getViertel('wissensstadt/stadt/erste-viertel')?.leitsatz).toBe(
				'Platzhalter-Leitsatz.',
			)
			expect(graph.bodyImages).toEqual(['wissensstadt/foto.svg'])
		})

		it('fails a <ViertelTeaser id> that points to an unknown Viertel, naming the file and the ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'body-viertel-teaser-unknown-id'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('wissensstadt', 'index.mdx'))
				expect(validationError.field).toBe('ViertelTeaser.id')
				expect(validationError.reason).toContain('wissensstadt/stadt/nichtvorhanden')
			}
		})

		it('fails a relative body image that does not exist, naming the file and the path', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'body-image-missing'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('wissensstadt', 'index.mdx'))
				expect(validationError.field).toBe('(body-image)')
				expect(validationError.reason).toContain('./fehlt.jpg')
			}
		})
	})

	describe('Translations (issue #36)', () => {
		it("inherits a Viertel's number and ID from the German document, taking Leitsatz and Steckbrief from the translation when present", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'translation-valid'), {
				locales: ['xx'],
			})

			const german = graph.getViertel('wissensstadt/stadt/erste-viertel')
			const translated = graph.getViertel('wissensstadt/stadt/erste-viertel', 'xx')

			expect(german?.number).toBe(1)
			expect(translated?.id).toBe(german?.id)
			expect(translated?.number).toBe(german?.number)
			// title isn't set by the translation, so it falls back to German.
			expect(translated?.title).toBe(german?.title)
			expect(translated?.leitsatz).toBe('Translated leitsatz.')
			expect(translated?.steckbrief.prozessansatz).toBe('Translated prozessansatz.')
			expect(translated?.steckbrief.bauform).toBe('Translated bauform.')
			expect(translated?.untertitel).toBe('Translated untertitel.')
			expect(translated?.body).toContain('Translated Testinhalt.')
			expect(translated?.url).toBe('/xx/start/stadt/translated-viertel')
		})

		it('resolves a translated Viertel slug to its prefixed localized URL, and lists it among the localized documents', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'translation-valid'), {
				locales: ['xx'],
			})

			expect(
				graph
					.getLocalizedDocuments('xx')
					.filter((entry) => entry.kind === 'viertel')
					.map((entry) => entry.document.id),
			).toEqual(['wissensstadt/stadt/erste-viertel'])

			const resolved = graph.resolveUrl('/xx/start/stadt/translated-viertel')
			expect(resolved?.kind).toBe('viertel')
			expect(resolved?.document.id).toBe('wissensstadt/stadt/erste-viertel')
			expect(resolved?.locale).toBe('xx')

			// The German Viertel's own URL is unaffected by the translation.
			const german = graph.resolveUrl('/wissensstadt/stadt/erste-viertel')
			expect(german?.kind).toBe('viertel')
			expect(german?.locale).toBeUndefined()
		})

		it('falls back to the German document when a locale has no translation', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'translation-valid'), {
				locales: ['xx'],
			})

			const fallback = graph.getSeite('wissensstadt/ohne-uebersetzung', 'xx')
			expect(fallback?.title).toBe('Ohne Übersetzung')
			expect(fallback?.description).toBe('Platzhalter für Tests.')
			expect(fallback?.body).toContain('Deutscher Testinhalt.')
			expect(fallback?.url).toBe('/xx/start/ohne-uebersetzung')
		})

		it('uses a translated slug for a prefixed localized URL, and the translated body', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'translation-valid'), {
				locales: ['xx'],
			})

			const translated = graph.getSeite('wissensstadt/mit-uebersetzung', 'xx')
			expect(translated?.title).toBe('With translation')
			expect(translated?.description).toBe('Placeholder for tests.')
			expect(translated?.body).toContain('Translated body.')
			expect(translated?.url).toBe('/xx/start/with-translation')

			// The German document and its URL are unaffected by the translation.
			const german = graph.getSeite('wissensstadt/mit-uebersetzung')
			expect(german?.title).toBe('Mit Übersetzung')
			expect(german?.body).toContain('Deutscher Testinhalt.')
			expect(german?.url).toBe('/wissensstadt/mit-uebersetzung')
		})

		it("uses a translated slug for the root Seite's own prefixed URL, instead of dropping it", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'translation-valid'), {
				locales: ['xx'],
			})

			const translated = graph.getSeite('wissensstadt', 'xx')
			expect(translated?.url).toBe('/xx/start')
		})

		it('has no configured locales, and no prefixed Seiten, by default', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'valid'))

			expect(graph.locales).toEqual([])
			expect(graph.getLocalizedDocuments('xx')).toEqual([])
			expect(graph.getSeite('wissensstadt/kontakt', 'xx')).toBeUndefined()
		})

		it('fails when a translation sets a non-translatable field, naming the file and the field', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'translation-invalid-field'), { locales: ['xx'] })
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('wissensstadt', 'index.xx.mdx'))
				expect(validationError.field).toBe('draft')
				expect(validationError.reason).toMatch(/translatable/i)
			}
		})
	})
	describe('Drafts on every type (issue #33)', () => {
		const dir = path.join(fixturesDir, 'drafts-all-types')
		const production = buildContentGraph(dir)
		const dev = buildContentGraph(dir, { development: true })
		function ids(documents: readonly { readonly id: string }[]) {
			return documents.map((item) => item.id)
		}

		function failure(contentDir: string, options = {}): ContentValidationError {
			try {
				buildContentGraph(path.join(fixturesDir, contentDir), options)
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				return error as ContentValidationError
			}
			throw new Error(`${contentDir}: expected a ContentValidationError`)
		}

		it('defaults draft to false on every type', () => {
			expect(production.viertel.every((item) => !item.draft)).toBe(true)
			expect(production.aufsaetze[0].draft).toBe(false)
			expect(production.getRundgang('wissensstadt/rundgaenge/r-a')?.draft).toBe(false)
		})

		it('hides a Draft of every type from the production lists and getters, and shows it in dev', () => {
			expect(ids(production.viertel)).toEqual(['wissensstadt/stadt/v-a', 'wissensstadt/stadt/v-c'])
			expect(ids(dev.viertel)).toEqual([
				'wissensstadt/stadt/v-a',
				'wissensstadt/stadt/v-b',
				'wissensstadt/stadt/v-c',
			])
			expect(production.getViertel('wissensstadt/stadt/v-b')).toBeUndefined()
			expect(dev.getViertel('wissensstadt/stadt/v-b')?.draft).toBe(true)

			expect(ids(production.aufsaetze)).toEqual(['wissensstadt/bibliothek/aufsaetze/a-pub'])
			expect(ids(dev.aufsaetze)).toHaveLength(3)
			expect(production.getAufsatz('wissensstadt/bibliothek/aufsaetze/a-draft')).toBeUndefined()

			expect(ids(production.kapitel)).toEqual(['wissensstadt/leitthema/k-a'])
			expect(ids(dev.kapitel)).toEqual(['wissensstadt/leitthema/k-a', 'wissensstadt/leitthema/k-b'])
			expect(ids(production.themen)).toEqual([
				'wissensstadt/themen/t-ort',
				'wissensstadt/themen/t-pub',
			])
			expect(ids(dev.themen)).toHaveLength(3)
			expect(ids(production.rundgaenge)).toEqual(['wissensstadt/rundgaenge/r-a'])
			expect(ids(dev.rundgaenge)).toEqual([
				'wissensstadt/rundgaenge/r-a',
				'wissensstadt/rundgaenge/r-b',
			])
			expect(production.getAbschnitt('wissensstadt/leitthema/k-a/ab-2')).toBeUndefined()
			expect(production.getStation('wissensstadt/rundgaenge/r-a/s-2')).toBeUndefined()
		})

		it('numbers the published Viertel without gaps, and a Draft takes its number in dev only', () => {
			expect(production.viertel.map((item) => item.number)).toEqual([1, 2])
			expect(production.getViertel('wissensstadt/stadt/v-c')?.number).toBe(2)
			expect(production.getViertel('wissensstadt/stadt/v-c')?.url).toBe('/wissensstadt/stadt/v-c')
			expect(dev.getViertel('wissensstadt/stadt/v-c')?.number).toBe(3)
		})

		it('counts Abschnitte and numbers them without gaps, leaving a Draft out', () => {
			const abschnitte = production.getAbschnitteByKapitel('wissensstadt/leitthema/k-a')
			expect(ids(abschnitte)).toEqual([
				'wissensstadt/leitthema/k-a/ab-1',
				'wissensstadt/leitthema/k-a/ab-3',
			])
			expect(abschnitte.map((item) => item.number)).toEqual(['1.1', '1.2'])
			expect(abschnitte.map((item) => item.url)).toEqual([
				'/wissensstadt/stadt/v-a/kapitel-1/1',
				'/wissensstadt/stadt/v-a/kapitel-1/2',
			])
			expect(
				dev.getAbschnitteByKapitel('wissensstadt/leitthema/k-a').map((item) => item.number),
			).toEqual(['1.1', '1.2', '1.3'])
			expect(production.getAbschnitteByKapitel('wissensstadt/leitthema/k-b')).toEqual([])
		})

		it('counts Stationen and numbers them from the Zentrum without gaps, leaving a Draft out', () => {
			const rundgang = production.getRundgang('wissensstadt/rundgaenge/r-a')
			expect(rundgang?.stationenCount).toBe(2)
			const stationen = production.getStationenByRundgang('wissensstadt/rundgaenge/r-a')
			expect(stationen.map((item) => item.number)).toEqual([0, 1])
			expect(stationen.map((item) => item.url)).toEqual([
				'/wissensstadt/rundgaenge/r-a/0',
				'/wissensstadt/rundgaenge/r-a/1',
			])
			expect(dev.getRundgang('wissensstadt/rundgaenge/r-a')?.stationenCount).toBe(3)
			expect(production.getStationenByRundgang('wissensstadt/rundgaenge/r-b')).toEqual([])
		})

		it('hides a Draft from the related lists', () => {
			expect(ids(production.getAufsaetzeByViertel('wissensstadt/stadt/v-a'))).toEqual([
				'wissensstadt/bibliothek/aufsaetze/a-pub',
			])
			expect(ids(dev.getAufsaetzeByViertel('wissensstadt/stadt/v-a'))).toEqual([
				'wissensstadt/bibliothek/aufsaetze/a-draft',
				'wissensstadt/bibliothek/aufsaetze/a-pub',
			])
			expect(ids(production.getStationenByOrt('wissensstadt/stadt/v-a'))).toEqual([
				'wissensstadt/rundgaenge/r-a/s-3',
			])
			expect(ids(dev.getStationenByOrt('wissensstadt/stadt/v-a'))).toEqual([
				'wissensstadt/rundgaenge/r-a/s-2',
				'wissensstadt/rundgaenge/r-a/s-3',
			])
			expect(ids(production.getThemenByKapitel('wissensstadt/leitthema/k-a'))).toEqual([
				'wissensstadt/themen/t-ort',
			])
			expect(ids(dev.getThemenByKapitel('wissensstadt/leitthema/k-a'))).toEqual([
				'wissensstadt/themen/t-draft',
				'wissensstadt/themen/t-ort',
			])
			expect(production.getKapitelByViertel('wissensstadt/stadt/v-c')).toBeUndefined()
			expect(dev.getKapitelByViertel('wissensstadt/stadt/v-c')?.id).toBe(
				'wissensstadt/leitthema/k-b',
			)
		})

		it('hides a Draft from Navigation, breadcrumbs and previous/next', () => {
			expect(production.getBreadcrumbs('wissensstadt/stadt/v-b')).toEqual([])
			expect(dev.getBreadcrumbs('wissensstadt/stadt/v-b').map((link) => link.id)).toEqual([
				'wissensstadt',
				'wissensstadt/stadt',
				'wissensstadt/stadt/v-b',
			])
			expect(production.getNext('wissensstadt/stadt/v-a')).toEqual({
				id: 'wissensstadt/stadt/v-c',
				url: '/wissensstadt/stadt/v-c',
				title: 'Viertel C',
				number: 2,
			})
			expect(dev.getNext('wissensstadt/stadt/v-a')?.id).toBe('wissensstadt/stadt/v-b')
			expect(production.getNext('wissensstadt/leitthema/k-a/ab-1')?.id).toBe(
				'wissensstadt/leitthema/k-a/ab-3',
			)
			expect(dev.getNext('wissensstadt/leitthema/k-a/ab-1')?.id).toBe(
				'wissensstadt/leitthema/k-a/ab-2',
			)
			expect(production.getNext('wissensstadt/rundgaenge/r-a/s-1')?.id).toBe(
				'wissensstadt/rundgaenge/r-a/s-3',
			)
		})

		it('skips a Draft Viertel as a previous/next neighbour, leaving the remaining numbers as assigned', () => {
			expect(production.getNext('wissensstadt/stadt/v-a')).toMatchObject({
				id: 'wissensstadt/stadt/v-c',
				number: 2,
			})
			expect(production.getPrevious('wissensstadt/stadt/v-c')).toMatchObject({
				id: 'wissensstadt/stadt/v-a',
				number: 1,
			})
			expect(dev.getNext('wissensstadt/stadt/v-a')).toMatchObject({
				id: 'wissensstadt/stadt/v-b',
				number: 2,
			})
			expect(dev.getNext('wissensstadt/stadt/v-b')).toMatchObject({
				id: 'wissensstadt/stadt/v-c',
				number: 3,
			})
		})

		it('hides a Draft from resolveUrl', () => {
			expect(production.resolveUrl('/wissensstadt/stadt/v-b')).toBeUndefined()
			expect(production.resolveUrl('/wissensstadt/stadt/v-c')?.kind).toBe('viertel')
			expect(dev.resolveUrl('/wissensstadt/stadt/v-b')?.kind).toBe('viertel')
			expect(production.resolveUrl('/wissensstadt/rundgaenge/r-b')).toBeUndefined()
		})

		it('keeps a Draft out of the Sitemap, in or out of dev', () => {
			const expected = [
				'wissensstadt',
				'wissensstadt/rundgaenge',
				'wissensstadt/rundgaenge/r-a',
				'wissensstadt/rundgaenge/r-a/s-1',
				'wissensstadt/rundgaenge/r-a/s-3',
				'wissensstadt/stadt',
				'wissensstadt/stadt/zentrum',
				'wissensstadt/stadt/v-a',
				'wissensstadt/stadt/v-c',
				'wissensstadt/themen',
				'wissensstadt/themen/t-ort',
				'wissensstadt/themen/t-pub',
				'wissensstadt/bibliothek/aufsaetze/a-pub',
				'wissensstadt/leitthema/k-a',
				'wissensstadt/leitthema/k-a/ab-1',
				'wissensstadt/leitthema/k-a/ab-3',
			]
			expect(ids(flattenNavigation(production.sitemap))).toEqual(expected)
			// In dev the Viertel are numbered with their Drafts, so the published
			// ones' URLs can differ, but the same documents are listed.
			expect(ids(flattenNavigation(dev.sitemap))).toEqual(expected)
		})

		it('hides a Draft from Menus: an entry naming one fails in production only', () => {
			const error = failure('menu-draft')
			expect(error.file).toBe(path.join('menus', 'header-wissensstadt.json'))
			expect(error.reason).toContain(path.join('wissensstadt', 'entwurf', 'index.mdx'))
		})

		it('fails a published Aufsatz referencing a Draft Viertel, naming both files', () => {
			const error = failure('draft-ref-aufsatz')
			expect(error.file).toBe(
				path.join('wissensstadt', 'bibliothek', 'aufsaetze', 'publiziert', 'index.mdx'),
			)
			expect(error.field).toBe('viertelId')
			expect(error.reason).toContain(path.join('wissensstadt', 'stadt', 'entwurf', 'index.mdx'))
			expect(() =>
				buildContentGraph(path.join(fixturesDir, 'draft-ref-aufsatz'), { development: true }),
			).not.toThrow()
		})

		it('fails a published body component naming a Draft Viertel, naming both files', () => {
			const error = failure('draft-ref-body')
			expect(error.file).toBe(path.join('wissensstadt', 'idee', 'index.mdx'))
			expect(error.field).toBe('ViertelTeaser.id')
			expect(error.reason).toContain(path.join('wissensstadt', 'stadt', 'entwurf', 'index.mdx'))
		})

		it('fails a published Station standing at a Draft Zentrum', () => {
			const error = failure('draft-ref-station')
			expect(error.file).toBe(path.join('wissensstadt', 'rundgaenge', 'r', 's', 'index.mdx'))
			expect(error.field).toBe('ortId')
			expect(error.reason).toContain(path.join('wissensstadt', 'stadt', 'zentrum', 'index.mdx'))
		})

		it('fails a published Abschnitt inside a Draft Kapitel, naming both files', () => {
			const error = failure('draft-ref-parent')
			expect(error.file).toBe(path.join('wissensstadt', 'leitthema', 'k', 'ab', 'index.mdx'))
			expect(error.field).toBe('(parent)')
			expect(error.reason).toContain(path.join('wissensstadt', 'leitthema', 'k', 'index.mdx'))
		})

		it('fails a published Mosaik-Baustein naming a Draft Abschnitt, naming both files (issue #190)', () => {
			const error = failure('draft-ref-mosaik-baustein')
			expect(error.file).toBe(
				path.join('wissensstadt', 'bibliothek', 'mosaik-bausteine', 'ein-baustein', 'index.mdx'),
			)
			expect(error.field).toBe('abschnittIds')
			expect(error.reason).toContain(
				path.join('wissensstadt', 'leitthema', 'verborgenes-kapitel', 'ein-abschnitt', 'index.mdx'),
			)
		})

		it('fails a published Dossier naming a Draft Ereignis, naming both files (issue #190)', () => {
			const error = failure('draft-ref-dossier')
			expect(error.file).toBe(
				path.join('wissensstadt', 'bibliothek', 'dossiers', 'publiziert', 'index.mdx'),
			)
			expect(error.field).toBe('ereignisId')
			expect(error.reason).toContain(
				path.join('wissensstadt', 'chronik', 'entwurf-ereignis', 'index.mdx'),
			)
		})

		it('fails a published Chronik-Eintrag naming a Draft Dossier, naming both files (issue #190)', () => {
			const error = failure('draft-ref-chronik-eintrag')
			expect(error.file).toBe(path.join('wissensstadt', 'chronik', 'index.mdx'))
			expect(error.field).toBe('eintraege')
			expect(error.reason).toContain(
				path.join('wissensstadt', 'bibliothek', 'dossiers', 'entwurf-dossier', 'index.mdx'),
			)
		})

		it('fails a published Aufsatz naming a Draft englischeFassung, naming both files (issue #190)', () => {
			const error = failure('draft-ref-englische-fassung')
			expect(error.file).toBe(
				path.join('wissensstadt', 'bibliothek', 'aufsaetze', 'publiziert', 'index.mdx'),
			)
			expect(error.field).toBe('englischeFassungId')
			expect(error.reason).toContain(
				path.join('wissensstadt', 'bibliothek', 'aufsaetze', 'entwurf-fassung', 'index.mdx'),
			)
		})

		it('exposes no Zentrum in production while it is a Draft', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'draft-ref-station'), {
				development: true,
			})
			expect(graph.zentrum?.draft).toBe(true)
		})

		it('still validates a Draft of a non-Seite type in full', () => {
			expect(failure('draft-invalid-viertel').field).toBe('leitsatz')
			expect(failure('draft-invalid-viertel', { development: true }).field).toBe('leitsatz')
		})
	})

	describe('Menus naming any type (issue #23)', () => {
		it('resolves an entry naming a Viertel or the Zentrum to its URL and Short title or title', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'menu-any-type'))

			expect(graph.getMenu('header-wissensstadt')).toEqual([
				{ url: '/wissensstadt/stadt/ein-viertel', label: 'Viertelkurz' },
				{ url: '/wissensstadt/stadt/zentrum', label: 'Zentrum' },
			])
		})
	})

	describe('Translations of every type (issue #36)', () => {
		const graph = buildContentGraph(path.join(fixturesDir, 'translation-all-types'), {
			locales: ['xx'],
		})

		it('validates and localizes an Aufsatz, with a prefixed URL under the translated area slug', () => {
			const aufsatz = graph.getAufsatz('wissensstadt/bibliothek/aufsaetze/ein-aufsatz', 'xx')
			expect(aufsatz?.title).toBe('Translated Aufsatz')
			expect(aufsatz?.body).toContain('Translated body.')
			expect(aufsatz?.url).toBe('/xx/wissensstadt/bibliothek/an-essay')
			expect(aufsatz?.viertelId).toBe('wissensstadt/stadt/erste-viertel')
			expect(graph.getAufsatz('wissensstadt/bibliothek/aufsaetze/ein-aufsatz')?.url).toBe(
				'/wissensstadt/bibliothek/ein-aufsatz',
			)
		})

		it("uses an ancestor Seite's translated slug wherever the URL contains it", () => {
			expect(graph.getViertel('wissensstadt/stadt/erste-viertel', 'xx')?.url).toBe(
				'/xx/wissensstadt/city/first-quarter',
			)
			expect(graph.getSeite('wissensstadt/stadt', 'xx')?.url).toBe('/xx/wissensstadt/city')
			expect(
				graph.getLocalizedDocuments('xx').find((entry) => entry.kind === 'zentrum')?.document.url,
			).toBe('/xx/wissensstadt/city/zentrum')
		})

		it("builds a Kapitel's, Abschnitt's and Station's URL from their translated parent", () => {
			expect(graph.getKapitel('wissensstadt/leitthema/ein-kapitel', 'xx')?.url).toBe(
				'/xx/wissensstadt/city/first-quarter/kapitel-1',
			)
			expect(graph.getKapitel('wissensstadt/leitthema/ein-kapitel', 'xx')?.title).toBe(
				'Translated Kapitel',
			)
			expect(graph.getKapitel('wissensstadt/leitthema/ein-kapitel', 'xx')?.untertitel).toBe(
				'Translated untertitel.',
			)
			const abschnitt = graph.getAbschnitt('wissensstadt/leitthema/ein-kapitel/ein-abschnitt', 'xx')
			expect(abschnitt?.url).toBe('/xx/wissensstadt/city/first-quarter/kapitel-1/1')
			expect(abschnitt?.leitsatz).toBe('Translated leitsatz.')
			expect(abschnitt?.jahr).toBe(1997)
			expect(graph.getStation('wissensstadt/rundgaenge/ein-rundgang/eine-station', 'xx')?.url).toBe(
				'/xx/wissensstadt/rundgaenge/ein-rundgang/a-station',
			)
		})

		it('falls back to the German document where a locale has no translation', () => {
			const fallback = graph.getAufsatz('wissensstadt/bibliothek/aufsaetze/ohne-uebersetzung', 'xx')
			expect(fallback?.title).toBe('Ohne Übersetzung')
			expect(fallback?.url).toBe('/xx/wissensstadt/bibliothek/ohne-uebersetzung')
		})

		it('resolves a localized URL of any type, and lists every type among the localized documents', () => {
			const resolved = graph.resolveUrl('/xx/wissensstadt/rundgaenge/ein-rundgang/a-station')
			expect(resolved?.kind).toBe('station')
			expect(resolved?.document.id).toBe('wissensstadt/rundgaenge/ein-rundgang/eine-station')
			expect(resolved?.locale).toBe('xx')

			const kinds = new Set(graph.getLocalizedDocuments('xx').map((entry) => entry.kind))
			expect([...kinds].sort()).toEqual(
				[
					'abschnitt',
					'aufsatz',
					'kapitel',
					'rundgang',
					'seite',
					'station',
					'viertel',
					'zentrum',
				].sort(),
			)
			expect(graph.getLocalizedDocuments('xx').every((entry) => entry.locale === 'xx')).toBe(true)
		})

		it('fails a translation setting a non-translatable field of an Aufsatz, naming file and field', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'translation-invalid-aufsatz'), {
					locales: ['xx'],
				})
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('wissensstadt', 'bibliothek', 'aufsaetze', 'ein-aufsatz', 'index.xx.mdx'),
				)
				expect(validationError.field).toBe('viertelId')
				expect(validationError.reason).toMatch(/translatable/i)
			}
		})

		it('fails a translation file next to no document, instead of skipping it', () => {
			expect.assertions(3)

			try {
				buildContentGraph(path.join(fixturesDir, 'translation-orphan'), { locales: ['xx'] })
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('wissensstadt', 'idee', 'index.xx.mdx'))
				expect(validationError.field).toBe('(translation)')
			}
		})

		it('ignores a translation file of an unconfigured locale', () => {
			expect(() => buildContentGraph(path.join(fixturesDir, 'translation-orphan'))).not.toThrow()
		})

		it("validates a Draft's translation but exposes neither", () => {
			const draftGraph = buildContentGraph(path.join(fixturesDir, 'translation-draft'), {
				locales: ['xx'],
			})
			expect(draftGraph.getSeite('wissensstadt/entwurf', 'xx')).toBeUndefined()
			expect(
				draftGraph
					.getLocalizedDocuments('xx')
					.filter((entry) => entry.kind === 'seite')
					.map((entry) => entry.document.id),
			).toEqual(['wissensstadt'])
		})
	})

	describe('Viertel order from wissensstadt/stadt/meta.json (issue #28)', () => {
		it('is not mistaken for a Seite order by Navigation', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'stadt-valid'))

			expect(graph.viertel.map((item) => item.id)).toEqual([
				'wissensstadt/stadt/erste-viertel',
				'wissensstadt/stadt/zweite-viertel',
			])
			expect(graph.getSeite('wissensstadt/stadt')).toBeDefined()
		})

		it('fails when wissensstadt/stadt/meta.json is missing', () => {
			expect.assertions(3)

			try {
				buildContentGraph(path.join(fixturesDir, 'stadt-order-missing-file'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('wissensstadt', 'stadt', 'meta.json'))
				expect(validationError.reason).toMatch(/not found/i)
			}
		})
	})

	describe('Bibliothek-Liste rows from wissensstadt/bibliothek/meta.json (issue #182)', () => {
		it('orders and numbers Aufsätze and Dossiers together by wissensstadt/bibliothek/meta.json, not natural order', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-eintraege-order'))

			expect(
				graph.bibliothekEintraege.map((entry) => [entry.nummer, entry.kind, entry.document.id]),
			).toEqual([
				[1, 'dossier', 'wissensstadt/bibliothek/dossiers/d1'],
				[2, 'aufsatz', 'wissensstadt/bibliothek/aufsaetze/b-aufsatz'],
				[3, 'aufsatz', 'wissensstadt/bibliothek/aufsaetze/a-aufsatz'],
			])
		})

		it('falls back to natural order, Aufsätze before Dossiers, when there is no wissensstadt/bibliothek/meta.json', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-eintraege-natural'))

			expect(
				graph.bibliothekEintraege.map((entry) => [entry.nummer, entry.kind, entry.document.id]),
			).toEqual([
				[1, 'aufsatz', 'wissensstadt/bibliothek/aufsaetze/a-aufsatz'],
				[2, 'aufsatz', 'wissensstadt/bibliothek/aufsaetze/b-aufsatz'],
				[3, 'dossier', 'wissensstadt/bibliothek/dossiers/d1'],
			])
		})

		it('fails when wissensstadt/bibliothek/meta.json lists an ID with no matching Bibliothek document', () => {
			expect.assertions(3)

			try {
				buildContentGraph(path.join(fixturesDir, 'bibliothek-eintraege-order-unknown-id'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.field).toBe('wissensstadt/bibliothek/aufsaetze/does-not-exist')
				expect(validationError.reason).toMatch(/no matching Bibliothek/i)
			}
		})

		it('fails when a Bibliothek document is missing from wissensstadt/bibliothek/meta.json', () => {
			expect.assertions(3)

			try {
				buildContentGraph(path.join(fixturesDir, 'bibliothek-eintraege-order-missing-child'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.field).toBe('wissensstadt/bibliothek/aufsaetze/b-aufsatz')
				expect(validationError.reason).toMatch(/missing from the Bibliothek order/i)
			}
		})

		it('collapses the gap a Draft neighbour leaves in production, and numbers it in place in development', () => {
			const dir = path.join(fixturesDir, 'bibliothek-eintraege-draft-gap')

			const production = buildContentGraph(dir)
			expect(
				production.bibliothekEintraege.map((entry) => [entry.nummer, entry.document.id]),
			).toEqual([
				[1, 'wissensstadt/bibliothek/aufsaetze/a-aufsatz'],
				[2, 'wissensstadt/bibliothek/aufsaetze/c-aufsatz'],
			])

			const development = buildContentGraph(dir, { development: true })
			expect(
				development.bibliothekEintraege.map((entry) => [entry.nummer, entry.document.id]),
			).toEqual([
				[1, 'wissensstadt/bibliothek/aufsaetze/a-aufsatz'],
				[2, 'wissensstadt/bibliothek/aufsaetze/b-aufsatz-draft'],
				[3, 'wissensstadt/bibliothek/aufsaetze/c-aufsatz'],
			])
		})
	})

	describe('Sitemap nesting (issue #60)', () => {
		it("nests each type under its area's Seite, in the documented order", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'drafts-all-types'), {
				development: false,
			})
			const ids = flattenNavigation(graph.sitemap).map((link) => link.id)

			// Stadt's documents directly follow the Stadt Seite, before Themen.
			expect(ids.indexOf('wissensstadt/stadt/zentrum')).toBe(ids.indexOf('wissensstadt/stadt') + 1)
			expect(ids.indexOf('wissensstadt/stadt/v-c')).toBeLessThan(ids.indexOf('wissensstadt/themen'))
			// Each Kapitel is followed by its own Abschnitte.
			expect(ids.slice(ids.indexOf('wissensstadt/leitthema/k-a'))).toEqual([
				'wissensstadt/leitthema/k-a',
				'wissensstadt/leitthema/k-a/ab-1',
				'wissensstadt/leitthema/k-a/ab-3',
			])
		})
	})

	describe('Sitemap tree (issue #60)', () => {
		it('nests each type under its area as NavigationNode children', () => {
			const { sitemap } = buildContentGraph(path.join(fixturesDir, 'drafts-all-types'))
			function child(node: typeof sitemap, id: string) {
				const found = node.children.find((item) => item.id === id)
				if (!found) throw new Error(`no sitemap child ${id}`)
				return found
			}

			expect(sitemap.id).toBe('wissensstadt')
			expect(sitemap.children.map((item) => item.id)).toEqual([
				'wissensstadt/rundgaenge',
				'wissensstadt/stadt',
				'wissensstadt/themen',
				'wissensstadt/bibliothek/aufsaetze/a-pub',
				'wissensstadt/leitthema/k-a',
			])
			expect(child(sitemap, 'wissensstadt/stadt').children.map((item) => item.id)).toEqual([
				'wissensstadt/stadt/zentrum',
				'wissensstadt/stadt/v-a',
				'wissensstadt/stadt/v-c',
			])
			expect(
				child(
					child(sitemap, 'wissensstadt/rundgaenge'),
					'wissensstadt/rundgaenge/r-a',
				).children.map((item) => item.id),
			).toEqual(['wissensstadt/rundgaenge/r-a/s-1', 'wissensstadt/rundgaenge/r-a/s-3'])
			expect(child(sitemap, 'wissensstadt/leitthema/k-a').children.map((item) => item.id)).toEqual([
				'wissensstadt/leitthema/k-a/ab-1',
				'wissensstadt/leitthema/k-a/ab-3',
			])
		})
	})

	describe('Breadcrumbs, previous and next for every type (issue #23, #82)', () => {
		const graph = buildContentGraph(path.join(fixturesDir, 'leitthema-valid'))
		const rundgangGraph = buildContentGraph(path.join(fixturesDir, 'rundgang-valid'))
		const themaGraph = buildContentGraph(path.join(fixturesDir, 'thema-valid'))

		it('walks Start, Stadt-side ancestors and the Kapitel for an Abschnitt', () => {
			expect(
				graph
					.getBreadcrumbs('wissensstadt/leitthema/erstes-kapitel/erster-abschnitt')
					.map((link) => link.id),
			).toEqual([
				'wissensstadt',
				'wissensstadt/stadt/erste-viertel',
				'wissensstadt/leitthema/erstes-kapitel',
				'wissensstadt/leitthema/erstes-kapitel/erster-abschnitt',
			])
		})

		it('walks Start, the Rundgang and the Station for a Station', () => {
			expect(
				rundgangGraph
					.getBreadcrumbs('wissensstadt/rundgaenge/besuch-im-zentrum/station-eins')
					.map((link) => link.id),
			).toEqual([
				'wissensstadt',
				'wissensstadt/rundgaenge/besuch-im-zentrum',
				'wissensstadt/rundgaenge/besuch-im-zentrum/station-eins',
			])
		})

		it('links Kapitel to their neighbours in Kapitel number order', () => {
			expect(graph.getNext('wissensstadt/leitthema/erstes-kapitel')).toEqual({
				id: 'wissensstadt/leitthema/zweites-kapitel',
				url: '/wissensstadt/stadt/zweite-viertel/kapitel-2',
				title: 'Zweites Kapitel',
			})
			expect(graph.getPrevious('wissensstadt/leitthema/zweites-kapitel')?.id).toBe(
				'wissensstadt/leitthema/erstes-kapitel',
			)
			expect(graph.getPrevious('wissensstadt/leitthema/erstes-kapitel')).toBeUndefined()
			expect(graph.getNext('wissensstadt/leitthema/zweites-kapitel')).toBeUndefined()
		})

		it('returns nothing for a type without a sequence, and for an unknown ID', () => {
			expect(graph.getNext('wissensstadt/stadt/zentrum')).toBeUndefined()
			expect(graph.getPrevious('wissensstadt/stadt/zentrum')).toBeUndefined()
			expect(graph.getBreadcrumbs('gibt-es-nicht')).toEqual([])
		})

		it("links Viertel to their neighbours in wissensstadt/stadt/meta.json order, each neighbour's number set", () => {
			expect(graph.getNext('wissensstadt/stadt/erste-viertel')).toEqual({
				id: 'wissensstadt/stadt/zweite-viertel',
				url: '/wissensstadt/stadt/zweite-viertel',
				title: 'Zweites Viertel',
				number: 2,
			})
			expect(graph.getPrevious('wissensstadt/stadt/zweite-viertel')).toEqual({
				id: 'wissensstadt/stadt/erste-viertel',
				url: '/wissensstadt/stadt/erste-viertel',
				title: 'Erstes Viertel',
				number: 1,
			})
			expect(graph.getPrevious('wissensstadt/stadt/erste-viertel')).toBeUndefined()
			expect(graph.getNext('wissensstadt/stadt/zweite-viertel')).toBeUndefined()
		})

		it('links Rundgänge to their neighbours in resolved list order, carrying no number', () => {
			expect(rundgangGraph.getNext('wissensstadt/rundgaenge/besuch-im-zentrum')).toEqual({
				id: 'wissensstadt/rundgaenge/ohne-zentrum',
				url: '/wissensstadt/rundgaenge/ohne-zentrum',
				title: 'Ohne Zentrum',
			})
			expect(rundgangGraph.getPrevious('wissensstadt/rundgaenge/ohne-zentrum')?.id).toBe(
				'wissensstadt/rundgaenge/besuch-im-zentrum',
			)
			expect(rundgangGraph.getPrevious('wissensstadt/rundgaenge/besuch-im-zentrum')).toBeUndefined()
			expect(rundgangGraph.getNext('wissensstadt/rundgaenge/ohne-zentrum')).toBeUndefined()
		})

		it('links Themen to their neighbours in Ortsleiste order — the Leitthema, then Themen-Orte by branch Kapitel number (issue #124) — carrying no number', () => {
			expect(themaGraph.getNext('wissensstadt/themen/eine-welt-fuer-morgen')).toEqual({
				id: 'wissensstadt/themen/ein-themen-ort',
				url: '/wissensstadt/themen/ein-themen-ort',
				title: 'Ein Themen-Ort',
			})
			expect(themaGraph.getPrevious('wissensstadt/themen/ein-themen-ort')?.id).toBe(
				'wissensstadt/themen/eine-welt-fuer-morgen',
			)
			expect(themaGraph.getPrevious('wissensstadt/themen/eine-welt-fuer-morgen')).toBeUndefined()
			expect(themaGraph.getNext('wissensstadt/themen/ein-themen-ort')).toBeUndefined()
		})
	})

	describe('Werk and Teil (issue #312)', () => {
		const atelier = 'atelier-fuer-innovationen'
		const directory = path.join(fixturesDir, 'atelier-valid')
		const graph = buildContentGraph(directory)
		const roman = `${atelier}/xenia`

		it('orders Werke and Teile by their order files and leaves Drafts out', () => {
			expect(graph.werke.map(({ id }) => id)).toEqual([roman, `${atelier}/vita`])
			expect(graph.getTeileByWerk(`${atelier}/vita`).map(({ title }) => title)).toEqual(['B', 'A'])
			expect(graph.teile.map(({ title }) => title)).toEqual([
				'Vorweg',
				'Zuerst',
				'Danach',
				'Anhang',
				'Ungenutzt',
				'B',
				'A',
			])
		})

		it("numbers only the role Teil, in the Werk's numbering style", () => {
			const facts = graph
				.getTeileByWerk(roman)
				.map(({ rolle, zustand, number }) => [rolle, zustand, number])

			expect(facts).toEqual([
				['prolog', 'vollstaendig', undefined],
				['teil', 'luecke', 'I'],
				['teil', 'vollstaendig', 'II'],
				['anhang', 'vollstaendig', undefined],
				['anhang', 'nicht-eingearbeitet', undefined],
			])
			expect(graph.getTeileByWerk(`${atelier}/vita`).map(({ number }) => number)).toEqual([
				'1',
				'2',
			])
		})

		it('gives a Werk and a Teil their folder path as address, without a number', () => {
			expect(graph.getWerk(roman)?.url).toBe(`/${roman}`)
			expect(graph.getTeil(`${roman}/danach`)?.url).toBe(`/${roman}/danach`)
			expect(graph.resolveUrl(`/${roman}/danach`)?.kind).toBe('teil')
			expect(graph.resolveUrl(`/${roman}/entwurf`)).toBeUndefined()
		})

		it('lists every H2 and H3 with an anchor of its own, equal headings included', () => {
			expect(graph.getTeil(`${roman}/zuerst`)?.outline).toEqual([
				{ id: 'der-anfang', title: 'Der Anfang', level: 2, hasGap: true },
				{ id: 'ein-kleiner-schritt', title: 'Ein kleiner Schritt', level: 3, hasGap: false },
				{ id: 'der-anfang-2', title: 'Der Anfang', level: 2, hasGap: true },
				{ id: 'das-ende', title: 'Das Ende', level: 2, hasGap: false },
			])
		})

		it('counts the marked gaps of a Teil and of its Werk, but none in a code block', () => {
			expect(graph.getTeil(`${roman}/zuerst`)?.gapCount).toBe(2)
			expect(graph.getTeil(`${roman}/danach`)?.gapCount).toBe(1)
			expect(graph.getWerk(roman)?.gapCount).toBe(3)
		})

		it('computes length and reading time from the text', () => {
			expect(graph.getTeil(`${roman}/danach`)).toMatchObject({
				wordCount: 3,
				readingTimeMinutes: 1,
			})
		})

		it('walks previous/next inside the Werk, past a Teil that is not worked in', () => {
			expect(graph.getPrevious(`${roman}/prolog`)).toBeUndefined()
			expect(graph.getNext(`${roman}/prolog`)?.title).toBe('Zuerst')
			expect(graph.getNext(`${roman}/danach`)?.title).toBe('Anhang')
			expect(graph.getNext(`${roman}/anhang`)).toBeUndefined()
			expect(graph.getPrevious(`${roman}/ungenutzt`)).toBeUndefined()
			expect(graph.getNext(`${roman}/ungenutzt`)).toBeUndefined()
		})

		it('nests Teile under Werk and Einstieg in breadcrumbs and Sitemap', () => {
			expect(graph.getBreadcrumbs(`${roman}/danach`).map(({ id }) => id)).toEqual([
				atelier,
				roman,
				`${roman}/danach`,
			])
			const einstieg = graph.sitemap.children.find(({ id }) => id === atelier)
			expect(einstieg?.children.map(({ id }) => id)).toEqual([
				`${atelier}/werkgeschichte`,
				roman,
				`${atelier}/vita`,
			])
			expect(einstieg?.children[1].children).toHaveLength(5)
		})

		it("continues the Werk's translated address and describes the translated text", () => {
			const translated = buildContentGraph(directory, { locales: ['xx'] })

			expect(translated.getTeil(`${roman}/danach`, 'xx')).toMatchObject({
				url: `/xx/${atelier}/xenia-xx/danach`,
				outline: [{ id: 'folgendes', title: 'Folgendes', level: 2, hasGap: false }],
				gapCount: 0,
				number: 'II',
				vermerk: 'Note',
			})
			expect(translated.getWerk(roman, 'xx')).toMatchObject({
				untertitel: 'Subtitle',
				entstehung: 'Entstanden 1990 bis 1991',
				jahre: '1990 to 1991',
				autor: 'Testperson',
			})
		})

		it("links a Werk to its place in the Werkgeschichte, by the page's address in the locale", () => {
			const translated = buildContentGraph(directory, { locales: ['xx'] })

			expect(translated.getWerkgeschichteUrl(roman)).toBe(`/${atelier}/werkgeschichte#xenia`)
			expect(translated.getWerkgeschichteUrl(roman, 'xx')).toBe(`/xx/${atelier}/history#xenia`)
			expect(graph.getFassungenByWerk(roman).map(({ datum }) => datum)).toEqual(['1999'])
			expect(graph.getWerkgeschichteUrl(`${atelier}/vita`)).toBeUndefined()
		})

		it('fails when the note on a Person names an unknown one (issue #313)', () => {
			expect(() => buildContentGraph(path.join(fixturesDir, 'zur-person-missing'))).toThrow(
				/zurPerson.*wissensstadt\/mitwirkende\/nicht-vorhanden/,
			)
		})

		it('has no Fassungen and no link without a published Werkgeschichte', () => {
			const withoutWerk = buildContentGraph(path.join(fixturesDir, 'atelier-without-werk'))

			expect(withoutWerk.fassungen).toEqual([])
			expect(withoutWerk.getWerkgeschichteUrl(roman)).toBeUndefined()
		})

		it('hides a Strang without a published Werk: no page, no Menu entry, no Sitemap group', () => {
			const withoutWerk = buildContentGraph(path.join(fixturesDir, 'atelier-without-werk'))

			expect(withoutWerk.resolveUrl(`/${atelier}`)).toBeUndefined()
			expect(withoutWerk.resolveUrl(`/${atelier}/werkgeschichte`)).toBeUndefined()
			expect(withoutWerk.seiten.map(({ id }) => id)).toEqual(['wissensstadt'])
			expect(flattenNavigation(withoutWerk.sitemap).map(({ id }) => id)).toEqual([
				'wissensstadt',
				'wissensstadt/stadt/zentrum',
			])
			expect(withoutWerk.getMenu(`header-${atelier}`)).toEqual([])
			expect(withoutWerk.sitemapGroups.map(({ strang }) => strang)).toEqual(['wissensstadt'])
			// It has no header Menu, so its one link is its front page.
			expect(withoutWerk.strangMenus).toEqual([
				{
					strang: 'wissensstadt',
					label: withoutWerk.site.straenge.wissensstadt.tagline,
					links: [{ url: '/wissensstadt', label: 'Start' }],
				},
			])
		})

		it('still shows a Strang without a published Werk in dev, except in the Sitemap', () => {
			const development = buildContentGraph(path.join(fixturesDir, 'atelier-without-werk'), {
				development: true,
			})

			expect(development.resolveUrl(`/${atelier}`)?.kind).toBe('seite')
			expect(development.getMenu(`header-${atelier}`)).not.toEqual([])
			expect(development.sitemapGroups.map(({ strang }) => strang)).toEqual(['wissensstadt'])
			expect(flattenNavigation(development.sitemap).map(({ id }) => id)).not.toContain(atelier)
		})

		it('leads from a Viertel back to the headings that link to it, except in a Draft (issue #323)', () => {
			const directory = path.join(fixturesDir, 'atelier-viertel-verweis')
			const viertelId = 'wissensstadt/stadt/ein-viertel'
			function verweise(development: boolean) {
				return buildContentGraph(directory, { development })
					.getVerweiseByViertel(viertelId)
					.map(({ teil, ueberschrift }) => [teil.id, ueberschrift.id])
			}

			expect(verweise(false)).toEqual([[`${atelier}/ein-werk/ein-teil`, 'rundgang-2']])
			expect(verweise(true)).toHaveLength(2)
			expect(graph.getVerweiseByViertel(viertelId)).toEqual([])
		})

		const werk = `${atelier}/ein-werk`
		it.each([
			['atelier-missing-teil', `${werk}/meta.json`, `${werk}/fehlt`, /no matching Teil/],
			['atelier-missing-teil-link', `${werk}/ein-teil/index.mdx`, '(body-link)', /fehlt/],
			['atelier-missing-image', `${werk}/ein-teil/index.mdx`, '(body-image)', /fehlt\.png/],
			['atelier-missing-anchor', `${werk}/ein-teil/index.mdx`, '(body-link)', /#der-schluss/],
			['atelier-missing-anchor-in-teil', 'impressum/index.mdx', '(body-link)', /#der-schluss/],
			[
				'atelier-viertel-verweis-missing',
				`${werk}/ein-teil/index.mdx`,
				'ViertelVerweis.id',
				/unknown ID: wissensstadt\/stadt\/fehlt/,
			],
			['atelier-teil-order-missing-file', `${werk}/meta.json`, '(teil-order)', /not found/],
			['atelier-werk-order-missing-file', `${atelier}/meta.json`, '(werk-order)', /not found/],
			['atelier-teil-order-against-rolle', `${werk}/meta.json`, `${werk}/prolog`, /role/],
			['atelier-nicht-eingearbeitet-in-series', `${werk}/ein-teil/index.mdx`, 'rolle', /anhang/],
			['atelier-teil-without-werk', `${atelier}/kein-werk/ein-teil/index.mdx`, '(parent)', /Werk/],
			[
				'atelier-werk-without-published-teil',
				`${werk}/index.mdx`,
				'(teil-order)',
				/published Teil/,
			],
			['atelier-below-teil', `${werk}/ein-teil/kapitel/index.mdx`, '(parent)', /one page/],
			['atelier-draft-werk', `${werk}/ein-teil/index.mdx`, '(parent)', /Draft/],
			[
				'atelier-werkgeschichte-with-teil',
				`${atelier}/werkgeschichte/ein-teil/index.mdx`,
				'(werk-slug)',
				/another slug/,
			],
			[
				'atelier-werkgeschichte-with-zaehlung',
				`${atelier}/werkgeschichte/index.mdx`,
				'(werk-slug)',
				/another slug/,
			],
		])('fails for %s, naming file and field', (fixture, file, field, reason) => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, fixture))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(file)
				expect(validationError.field).toBe(field)
				expect(validationError.reason).toMatch(reason)
			}
		})
	})

	describe('Person', () => {
		it('resolves a Person under /wissensstadt/mitwirkende and keeps it out of the Bibliothek', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-valid'))

			const person = graph.getPerson('wissensstadt/mitwirkende/eine-person')
			expect(person).toMatchObject({
				url: '/wissensstadt/mitwirkende/eine-person',
				gruppe: 'partner',
				aufgabe: 'Platzhalter-Aufgabe',
			})
			expect(graph.resolveUrl('/wissensstadt/mitwirkende/eine-person')?.kind).toBe('person')
			expect(graph.bibliothekEintraege.map((entry) => entry.document.id)).not.toContain(
				'wissensstadt/mitwirkende/eine-person',
			)
		})

		it('fails a Person without gruppe, naming the file and the field', () => {
			expect(() => buildContentGraph(path.join(fixturesDir, 'person-without-gruppe'))).toThrow(
				/gruppe/,
			)
		})
	})
})

// An invented site with one Werk, to which each test adds its own Aufsatz body.
const AUFSATZ_SITE = fileURLToPath(
	new URL('../../components/aufsatz/__fixtures__/aufsatz-detail-valid', import.meta.url),
)
const aufsatzRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aufsatz-footnotes-'))

afterAll(() => fs.rmSync(aufsatzRoot, { recursive: true, force: true }))

function buildWithAufsatz(name: string, body: string) {
	const directory = path.join(aufsatzRoot, name)
	fs.cpSync(AUFSATZ_SITE, directory, { recursive: true })
	fs.writeFileSync(
		path.join(directory, 'wissensstadt/bibliothek/aufsaetze/nur-werk/index.mdx'),
		`---\ntitle: T\ndescription: D\nwerkId: atelier-fuer-innovationen/ein-werk\n---\n\n${body}\n`,
	)
	return () => buildContentGraph(directory)
}

describe('the text of an Aufsatz', () => {
	it('fails for a footnote that could not be listed properly, as in a Teil', () => {
		expect(buildWithAufsatz('alone', '<Fussnote>Eins</Fussnote>')).toThrow(/on a line of its own/)
	})

	it('needs a description of each picture when it belongs to a Werk', () => {
		expect(buildWithAufsatz('alt', '![](./bild.svg)')).toThrow(/without a description/)
	})
})
