import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { ContentValidationError } from './errors'
import type { ContentGraph } from './graph'
import { buildContentGraph } from './graph'
import { flattenNavigation } from './sitemap'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')

describe('buildContentGraph', () => {
	it('resolves a valid Seite to its ID and URL', () => {
		const graph = buildContentGraph(path.join(fixturesDir, 'valid'))

		const start = graph.getSeite('')
		expect(start?.id).toBe('')
		expect(start?.url).toBe('/')
		expect(start?.title).toBe('Start')

		const kontakt = graph.getSeite('kontakt')
		expect(kontakt?.id).toBe('kontakt')
		expect(kontakt?.url).toBe('/kontakt')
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
			expect(validationError.file).toBe(path.join('kontakt', 'index.mdx'))
			expect(validationError.field).toBe('description')
			expect(validationError.reason).toMatch(/string/i)
		}
	})

	describe('areaIds', () => {
		it.each([
			['start', '/'],
			['stadt', '/stadt'],
			['rundgaenge', '/rundgaenge'],
			['themen', '/themen'],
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
			['sitemap-all-types', 'stadt/ein-viertel'],
			['sitemap-all-types', 'stadt/zentrum'],
			['sitemap-all-types', 'leitthema/ein-kapitel'],
			['sitemap-all-types', 'leitthema/ein-kapitel/ein-abschnitt'],
			['sitemap-all-types', 'rundgaenge/ein-rundgang'],
			['sitemap-all-types', 'rundgaenge/ein-rundgang/eine-station'],
			['sitemap-all-types', 'themen/ein-thema'],
			['sitemap-all-types', 'bibliothek/aufsaetze/ein-aufsatz'],
			['sitemap-all-types', 'bibliothek/dossiers/ein-dossier'],
			['sitemap-all-types', 'bibliothek/mosaik-bausteine/ein-baustein'],
			['sitemap-all-types', 'chronik/ein-ereignis'],
			['bibliothek-valid', 'mitwirkende/eine-person'],
			['dossier-eintrag-order-valid', 'bibliothek/dossiers/ein-dossier/zweiter'],
		])('answers for every content type: %s, %s', (fixture, id) => {
			const ofType = buildContentGraph(path.join(fixturesDir, fixture))

			expect(ofType.getStrang(id)).toBe('shared')
		})

		it('has no answer for an unknown document, nor for a Draft in a production graph', () => {
			const development = buildContentGraph(path.join(fixturesDir, 'straenge'), {
				development: true,
			})

			expect(graph.getStrang('wissensstadt/unbekannt')).toBeUndefined()
			expect(graph.getStrang('wissensstadt/ein-entwurf')).toBeUndefined()
			expect(development.getStrang('wissensstadt/ein-entwurf')).toBe('wissensstadt')
		})

		it('keeps a document in the Atelier folder a plain Seite at its folder path', () => {
			expect(graph.resolveUrl('/atelier-fuer-innovationen/ein-werk')).toMatchObject({
				kind: 'seite',
				document: { id: 'atelier-fuer-innovationen/ein-werk' },
			})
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
				expect(trailIds(graph, 'stadt/zentrum')).toEqual([root, 'stadt/zentrum'])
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
				'datenschutz',
				'impressum',
				'impressum/wissensstadt',
				'wissensstadt-archiv',
				'sitemap',
				'wissensstadt',
				'wissensstadt/eine-seite',
				'wissensstadt/zweite-seite',
				'stadt/zentrum',
			])
		})

		it('lists every published page once in the Sitemap without a document at "/"', () => {
			expect(flattenNavigation(withoutRoot.sitemap).map((link) => link.id)).toEqual([
				'wissensstadt',
				'wissensstadt/eine-seite',
				'wissensstadt/zweite-seite',
				'atelier-fuer-innovationen',
				'atelier-fuer-innovationen/ein-werk',
				'datenschutz',
				'impressum',
				'sitemap',
				'stadt/zentrum',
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
			const withoutStraenge = buildContentGraph(path.join(fixturesDir, 'valid'))

			expect(withRoot.getFrontPage('wissensstadt').url).toBe('/wissensstadt')
			expect(withRoot.getFrontPage('shared').url).toBe('/')
			expect(withoutRoot.getFrontPage('atelier-fuer-innovationen').url).toBe(
				'/atelier-fuer-innovationen',
			)
			expect(withoutRoot.getFrontPage('shared').url).toBe('/wissensstadt')
			expect(withoutStraenge.getFrontPage('wissensstadt').url).toBe('/')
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
			expect(graph.sitemap.children.map((link) => link.id)).toEqual(['impressum', 'stadt/zentrum'])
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
		const wissensstadt = {
			tagline: 'Test-Tagline',
			homeUrl: '/wissensstadt',
			menu: [{ url: '/wissensstadt/eine-seite', label: 'Eine Seite' }],
		}

		it('takes tagline, home link and header Menu from the Strang of the document', () => {
			expect(graph.getHeader('wissensstadt/eine-seite')).toEqual(wissensstadt)
			expect(graph.getHeader('atelier-fuer-innovationen/ein-werk')).toEqual({
				tagline: 'Atelier-Tagline',
				homeUrl: '/atelier-fuer-innovationen',
				menu: [{ url: '/atelier-fuer-innovationen/ein-werk', label: 'Ein Werk' }],
			})
		})

		it('is the one of the Wissensstadt for a shared page and for no document', () => {
			expect(graph.getHeader('impressum')).toEqual(wissensstadt)
			expect(graph.getHeader(undefined)).toEqual(wissensstadt)
		})

		it('links home to the document at "/" where that is the configured front page', () => {
			const beforeTheMove = buildContentGraph(path.join(fixturesDir, 'valid'))

			expect(beforeTheMove.getHeader('').homeUrl).toBe('/')
		})
	})

	describe('Navigation', () => {
		it('orders children by meta.json, builds the tree and resolves breadcrumbs and previous/next, preferring the Short title', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'navigation-ordered'))

			expect(graph.navigation.id).toBe('')
			expect(graph.navigation.title).toBe('Start')
			expect(graph.navigation.children.map((child) => child.id)).toEqual([
				'zweite',
				'erste',
				'dritte',
			])
			expect(graph.navigation.children.map((child) => child.title)).toEqual([
				'Zweite',
				'Erste',
				'Dritte Testseite',
			])

			expect(graph.getBreadcrumbs('erste')).toEqual([
				{ id: '', url: '/', title: 'Start' },
				{ id: 'erste', url: '/erste', title: 'Erste' },
			])

			expect(graph.getPrevious('erste')).toEqual({ id: 'zweite', url: '/zweite', title: 'Zweite' })
			expect(graph.getNext('erste')).toEqual({
				id: 'dritte',
				url: '/dritte',
				title: 'Dritte Testseite',
			})
			expect(graph.getPrevious('zweite')).toBeUndefined()
			expect(graph.getNext('dritte')).toBeUndefined()
		})

		it('orders a nested folder by its meta.json, which lists full document IDs', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'navigation-nested'))

			expect(graph.getBreadcrumbs('eltern/erstes')).toEqual([
				{ id: '', url: '/', title: 'Start' },
				{ id: 'eltern', url: '/eltern', title: 'Eltern' },
				{ id: 'eltern/erstes', url: '/eltern/erstes', title: 'Erstes Kind' },
			])
			expect(graph.getPrevious('eltern/erstes')).toEqual({
				id: 'eltern/zweites',
				url: '/eltern/zweites',
				title: 'Zweites Kind',
			})
			expect(graph.getNext('eltern/zweites')).toEqual({
				id: 'eltern/erstes',
				url: '/eltern/erstes',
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
				expect(validationError.file).toBe('meta.json')
				expect(validationError.field).toBe('nichtvorhanden')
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
				expect(validationError.file).toBe('meta.json')
				expect(validationError.field).toBe('zweite')
				expect(validationError.reason).toMatch(/missing/i)
			}
		})
	})

	describe('Sitemap', () => {
		it("defaults a Seite's draft to false", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'valid'))

			expect(graph.getSeite('')?.draft).toBe(false)
		})

		it('lists the Navigation tree flattened, in order, leaving out a Draft but keeping its published children', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'sitemap-draft'))

			expect(flattenNavigation(graph.sitemap)).toEqual([
				{ id: '', url: '/', title: 'Start' },
				{ id: 'entwurf/kind', url: '/entwurf/kind', title: 'Kind' },
				{ id: 'veroeffentlicht', url: '/veroeffentlicht', title: 'Veröffentlicht' },
				// The fixture's mandatory Zentrum (#28): no Viertel here, so this is
				// the whole Stadt block.
				{ id: 'stadt/zentrum', url: '/stadt/zentrum', title: 'Zentrum' },
			])
		})

		it('lists every content type in its own area block, in the order each type documents', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'sitemap-all-types'))

			expect(flattenNavigation(graph.sitemap).map((item) => item.id)).toEqual([
				'',
				'stadt/zentrum',
				'stadt/ein-viertel',
				'bibliothek/aufsaetze/ein-aufsatz',
				'bibliothek/dossiers/ein-dossier',
				'bibliothek/mosaik-bausteine/ein-baustein',
				'leitthema/ein-kapitel',
				'leitthema/ein-kapitel/ein-abschnitt',
				'themen/ein-thema',
				'rundgaenge/ein-rundgang',
				'rundgaenge/ein-rundgang/eine-station',
				'chronik/ein-ereignis',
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

			expect(dev.getSeite('entwurf')).toBeDefined()
			expect(dev.seiten.map((seite) => seite.id)).toContain('entwurf')
			expect(dev.navigation.children.map((child) => child.id)).toEqual([
				'entwurf',
				'veroeffentlicht',
			])

			expect(production.getSeite('entwurf')).toBeUndefined()
			expect(production.seiten.map((seite) => seite.id)).not.toContain('entwurf')
			expect(production.navigation.children.map((child) => child.id)).toEqual([
				'entwurf/kind',
				'veroeffentlicht',
			])
		})

		it('omits a Draft ancestor from breadcrumbs in production, but keeps it in dev', () => {
			const dev = buildContentGraph(path.join(fixturesDir, 'sitemap-draft'), {
				development: true,
			})
			const production = buildContentGraph(path.join(fixturesDir, 'sitemap-draft'))

			expect(dev.getBreadcrumbs('entwurf/kind').map((link) => link.id)).toEqual([
				'',
				'entwurf',
				'entwurf/kind',
			])
			expect(production.getBreadcrumbs('entwurf/kind').map((link) => link.id)).toEqual([
				'',
				'entwurf/kind',
			])
		})

		it('links previous/next across a hidden Draft parent in production, matching the reparented tree', () => {
			const dev = buildContentGraph(path.join(fixturesDir, 'sitemap-draft'), {
				development: true,
			})
			const production = buildContentGraph(path.join(fixturesDir, 'sitemap-draft'))

			expect(dev.getNext('entwurf')?.id).toBe('veroeffentlicht')
			expect(dev.getNext('entwurf/kind')).toBeUndefined()

			expect(production.getNext('entwurf/kind')?.id).toBe('veroeffentlicht')
			expect(production.getPrevious('veroeffentlicht')?.id).toBe('entwurf/kind')
			expect(production.getPrevious('entwurf/kind')).toBeUndefined()
		})

		it('fails a Draft with invalid frontmatter the same way any Seite does', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'draft-invalid'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('entwurf', 'index.mdx'))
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
				expect(validationError.field).toBe('entwurf')
				expect(validationError.reason).toContain(path.join('entwurf', 'index.mdx'))
			}
		})

		it('resolves the same Menu entry in dev, the one restriction development lifts', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'menu-draft'), {
				development: true,
			})

			expect(graph.getMenu('header-wissensstadt')).toEqual([{ url: '/entwurf', label: 'Entwurf' }])
		})
	})

	describe('site data', () => {
		it('reads the site name, the tagline and front page of each Strang, base URL, repository and copyright from site.json', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'valid'))

			expect(graph.site).toEqual({
				name: 'Testname',
				straenge: {
					wissensstadt: { tagline: 'Test-Tagline', frontPageId: '' },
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
				{ url: '/mit-kurztitel', label: 'Kurz' },
				{ url: '/ohne-kurztitel', label: 'Testseite ohne Kurztitel' },
				{ url: 'https://extern.example.com', label: 'Extern' },
			])
		})

		it('returns an empty list for a Menu with no file', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'menu-valid'))

			expect(graph.getMenu('footer')).toEqual([])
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

		it('resolves a grouped Menu to labelled groups of links', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'menu-groups-valid'))

			expect(graph.getMenu('footer')).toEqual([
				{
					label: 'Entdecken',
					links: [
						{ url: '/mit-kurztitel', label: 'Kurz' },
						{ url: 'https://extern.example.com', label: 'Extern' },
					],
				},
				{ label: 'Lesen', links: [{ url: '/ohne-kurztitel', label: 'Testseite ohne Kurztitel' }] },
			])
		})

		it('fails when a Menu mixes Menu entries and Menu groups', () => {
			expect.assertions(3)

			try {
				buildContentGraph(path.join(fixturesDir, 'menu-groups-mixed'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('menus', 'header-wissensstadt.json'))
				expect(validationError.reason).toMatch(/mix/i)
			}
		})

		it('fails when a Menu group is empty', () => {
			expect.assertions(3)

			try {
				buildContentGraph(path.join(fixturesDir, 'menu-groups-empty'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('menus', 'header-wissensstadt.json'))
				expect(validationError.reason).toMatch(/no entries/i)
			}
		})

		it('fails when a Menu group entry lists an unknown ID, the same way a flat entry does', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'menu-groups-unknown-id'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('menus', 'header-wissensstadt.json'))
				expect(validationError.field).toBe('nichtvorhanden')
				expect(validationError.reason).toMatch(/unknown|no matching/i)
			}
		})

		it('fails when a Menu group entry references a Draft in production, the same way a flat entry does', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'menu-groups-draft'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('menus', 'header-wissensstadt.json'))
				expect(validationError.field).toBe('entwurf')
				expect(validationError.reason).toContain(path.join('entwurf', 'index.mdx'))
			}
		})

		it('fails when header, which must resolve flat, is grouped instead', () => {
			expect.assertions(3)

			try {
				buildContentGraph(path.join(fixturesDir, 'menu-shape-mismatch'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('menus', 'header-wissensstadt.json'))
				expect(validationError.reason).toMatch(/flat/i)
			}
		})
	})

	describe('Viertel and Zentrum', () => {
		it('numbers the Viertel by their position in stadt/meta.json, ignoring any frontmatter number', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'stadt-valid'))

			expect(graph.viertel.map((viertel) => viertel.id)).toEqual([
				'stadt/erste-viertel',
				'stadt/zweite-viertel',
			])
			expect(graph.viertel.map((viertel) => viertel.number)).toEqual([1, 2])
			// erste-viertel's frontmatter sets `number: 99`; its real number still
			// comes from its position (1), proving frontmatter can't set it.
			expect(graph.getViertel('stadt/erste-viertel')?.number).toBe(1)
		})

		it('reads the Leitsatz and Steckbrief from structured frontmatter fields', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'stadt-valid'))

			const viertel = graph.getViertel('stadt/erste-viertel')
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

			expect(graph.getViertel('stadt/erste-viertel')?.untertitel).toBe('Platzhalter-Untertitel.')
			// zweite-viertel sets neither; both stay optional.
			expect(graph.getViertel('stadt/zweite-viertel')?.untertitel).toBeUndefined()
		})

		it("resolves a Viertel's Hinweis to the target's Short title, falling back to its title, and its URL", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'stadt-valid'))

			expect(graph.getViertel('stadt/erste-viertel')?.hinweis).toEqual({
				shortTitle: 'Idee',
				url: '/idee',
			})
			// zweite-viertel sets no hinweisId; it stays undefined rather than
			// resolving to something.
			expect(graph.getViertel('stadt/zweite-viertel')?.hinweis).toBeUndefined()
		})

		it('resolves the same Hinweis on graph.viertel, not only on getViertel (issue #95)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'stadt-valid'))

			expect(graph.viertel.find((item) => item.id === 'stadt/erste-viertel')?.hinweis).toEqual({
				shortTitle: 'Idee',
				url: '/idee',
			})
		})

		it('loads the Zentrum as its own type, not a Viertel and with no number', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'stadt-valid'))

			expect(graph.zentrum?.id).toBe('stadt/zentrum')
			expect(graph.zentrum?.url).toBe('/stadt/zentrum')
			expect(graph.zentrum?.title).toBe('Zentrum')
			expect(graph.zentrum).not.toHaveProperty('number')
		})

		it('tags every Viertel and the Zentrum with their own kind discriminant (issue #140)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'stadt-valid'))

			expect(graph.getViertel('stadt/erste-viertel')?.kind).toBe('viertel')
			expect(graph.zentrum?.kind).toBe('zentrum')
		})

		it('getOrt resolves a Viertel or the Zentrum by id, undefined for anything else (issue #140)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'stadt-valid'))

			expect(graph.getOrt('stadt/erste-viertel')).toBe(graph.getViertel('stadt/erste-viertel'))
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

			const stadt = graph.getSeite('stadt')
			expect(stadt?.url).toBe('/stadt')
			expect(stadt?.shortTitle).toBe('Stadtplan')
		})

		it('fails when the Viertel order file lists an unknown ID, naming the file and the ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'stadt-order-unknown-id'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('stadt', 'meta.json'))
				expect(validationError.field).toBe('stadt/nichtvorhanden')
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
				expect(validationError.file).toBe(path.join('stadt', 'meta.json'))
				expect(validationError.field).toBe('stadt/erste-viertel')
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
				expect(validationError.file).toBe(path.join('stadt', 'erste-viertel', 'index.mdx'))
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
				expect(validationError.file).toBe(path.join('stadt', 'erste-viertel', 'index.mdx'))
				expect(validationError.field).toBe('hinweisId')
				expect(validationError.reason).toContain(path.join('entwurf', 'index.mdx'))
			}
		})
	})

	describe('Aufsatz', () => {
		it('resolves an Aufsatz to its ID, URL and Viertel reference', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'aufsatz-valid'))

			expect(graph.aufsaetze.map((aufsatz) => aufsatz.id)).toEqual([
				'bibliothek/aufsaetze/erster-aufsatz',
				'bibliothek/aufsaetze/zweiter-aufsatz',
			])

			const erster = graph.getAufsatz('bibliothek/aufsaetze/erster-aufsatz')
			expect(erster?.url).toBe('/bibliothek/erster-aufsatz')
			expect(erster?.title).toBe('Erster Aufsatz')
			expect(erster?.viertelId).toBe('stadt/erste-viertel')
		})

		it('walks every Aufsatz as a previous/next sequence, in loader order (issue #183: the Ortsleiste\'s "Vorheriger/Nächster Aufsatz" buttons)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'aufsatz-valid'))

			expect(graph.getNext('bibliothek/aufsaetze/erster-aufsatz')?.id).toBe(
				'bibliothek/aufsaetze/zweiter-aufsatz',
			)
			expect(graph.getPrevious('bibliothek/aufsaetze/zweiter-aufsatz')?.id).toBe(
				'bibliothek/aufsaetze/erster-aufsatz',
			)
			expect(graph.getPrevious('bibliothek/aufsaetze/erster-aufsatz')).toBeUndefined()
			expect(graph.getNext('bibliothek/aufsaetze/zweiter-aufsatz')).toBeUndefined()
		})

		it('computes the reading time from the body word count', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'aufsatz-valid'))

			// erster-aufsatz's body is 201 words; at 200 words/minute that rounds
			// up to 2 minutes, proving it's computed, not a fixed value.
			expect(graph.getAufsatz('bibliothek/aufsaetze/erster-aufsatz')?.readingTimeMinutes).toBe(2)
			// zweiter-aufsatz's body is a few words; reading time floors at 1.
			expect(graph.getAufsatz('bibliothek/aufsaetze/zweiter-aufsatz')?.readingTimeMinutes).toBe(1)
		})

		it('extracts the "Inhalt" table of contents from the body\'s H2 headings, in order, disambiguating a repeated title (issue #183)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'aufsatz-toc'))

			expect(graph.getAufsatz('bibliothek/aufsaetze/mit-abschnitten')?.toc).toEqual([
				{ id: 'erster-abschnitt', title: 'Erster Abschnitt' },
				{ id: 'zweiter-abschnitt', title: 'Zweiter Abschnitt' },
				{ id: 'erster-abschnitt-2', title: 'Erster Abschnitt' },
			])
		})

		it('has an empty table of contents when the body sets no H2 heading (issue #183)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'aufsatz-toc'))

			expect(graph.getAufsatz('bibliothek/aufsaetze/ohne-abschnitte')?.toc).toEqual([])
		})

		it("derives each Viertel's related Aufsätze from the references, never from the Viertel itself", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'aufsatz-valid'))

			expect(
				graph.getAufsaetzeByViertel('stadt/erste-viertel').map((aufsatz) => aufsatz.id),
			).toEqual(['bibliothek/aufsaetze/erster-aufsatz'])
			expect(
				graph.getAufsaetzeByViertel('stadt/zweite-viertel').map((aufsatz) => aufsatz.id),
			).toEqual(['bibliothek/aufsaetze/zweiter-aufsatz'])
			expect(graph.getViertel('stadt/erste-viertel')).not.toHaveProperty('aufsaetze')
		})

		it('fails when an Aufsatz references a missing Viertel, naming the file, field and ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'aufsatz-missing-viertel'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('bibliothek', 'aufsaetze', 'verwaister-aufsatz', 'index.mdx'),
				)
				expect(validationError.field).toBe('viertelId')
				expect(validationError.reason).toContain('stadt/nichtvorhanden')
			}
		})

		it('resolves autor, jahr, originalUrl and englischeFassungId, all optional (issue #190)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-valid'))

			const aufsatz = graph.getAufsatz('bibliothek/aufsaetze/ein-aufsatz')
			expect(aufsatz?.autor).toBe('Platzhalter-Autor')
			expect(aufsatz?.jahr).toBe(1930)
			expect(aufsatz?.originalUrl).toBe('https://example.com/original')
			expect(aufsatz?.englischeFassungId).toBe('bibliothek/aufsaetze/englische-fassung')

			const englischeFassung = graph.getAufsatz('bibliothek/aufsaetze/englische-fassung')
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
					path.join('bibliothek', 'aufsaetze', 'ein-aufsatz', 'index.mdx'),
				)
				expect(validationError.field).toBe('englischeFassungId')
				expect(validationError.reason).toContain('bibliothek/aufsaetze/nicht-vorhanden')
			}
		})
	})

	describe('Dossier, Mosaik-Baustein and Ereignis (issue #190)', () => {
		it("resolves a Dossier's ereignisId and computes its Umfang line from inhalt", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-valid'))

			const dossier = graph.getDossier('bibliothek/dossiers/ein-dossier')
			expect(dossier?.url).toBe('/bibliothek/ein-dossier')
			expect(dossier?.ereignisId).toBe('chronik/ein-ereignis')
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
					path.join('bibliothek', 'dossiers', 'ein-dossier', 'index.mdx'),
				)
				expect(validationError.field).toBe('ereignisId')
				expect(validationError.reason).toContain('chronik/nicht-vorhanden')
			}
		})

		it("derives a Mosaik-Baustein's label and Viertel from its Abschnitte", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'mosaik-baustein-label'))

			const baustein = graph.getMosaikBaustein('bibliothek/mosaik-bausteine/ein-baustein')
			expect(baustein?.url).toBe('/bibliothek/ein-baustein')
			expect(baustein?.label).toBe('4_3')
			expect(baustein?.viertelId).toBe('stadt/viertes-viertel')
		})

		it('fails when a Mosaik-Baustein names a missing Abschnitt, naming the file, field and ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'mosaik-baustein-missing-abschnitt'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('bibliothek', 'mosaik-bausteine', 'ein-baustein', 'index.mdx'),
				)
				expect(validationError.field).toBe('abschnittIds')
				expect(validationError.reason).toContain('leitthema/ein-kapitel/nicht-vorhanden')
			}
		})

		it('resolves an Ereignis to its own page under /chronik/{slug}', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-valid'))

			const ereignis = graph.getEreignis('chronik/ein-ereignis')
			expect(ereignis?.url).toBe('/chronik/ein-ereignis')
			expect(ereignis?.jahr).toBe(1848)
		})

		it('finds the Dossier whose ereignisId names an Ereignis (issue #186), undefined when none does', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-valid'))

			expect(graph.getDossierByEreignis('chronik/ein-ereignis')?.id).toBe(
				'bibliothek/dossiers/ein-dossier',
			)
			expect(graph.getDossierByEreignis('chronik/ohne-dossier')).toBeUndefined()
		})

		it('finds a Viertel\'s Dossiers by viertelId and its Mosaik-Bausteine by their derived viertelId (issue #185, "Mehr aus dem Viertel")', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-valid'))

			expect(graph.getDossiersByViertel('stadt/ein-viertel').map((dossier) => dossier.id)).toEqual([
				'bibliothek/dossiers/ein-dossier',
			])
			expect(graph.getDossiersByViertel('stadt/unbekannt')).toEqual([])

			expect(
				graph.getMosaikBausteineByViertel('stadt/ein-viertel').map((baustein) => baustein.id),
			).toEqual(['bibliothek/mosaik-bausteine/ein-baustein'])
			expect(graph.getMosaikBausteineByViertel('stadt/unbekannt')).toEqual([])
		})

		it('fails when two Bibliothek documents share a slug across types', () => {
			expect.assertions(2)

			try {
				buildContentGraph(path.join(fixturesDir, 'bibliothek-duplicate-slug'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.reason).toContain('/bibliothek/ein-aufsatz')
			}
		})
	})

	describe('Dossier order from bibliothek/dossiers/meta.json (issue #184)', () => {
		it('orders and numbers Dossiers by the optional meta.json, Drafts excluded without gaps', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'dossier-order-valid'))

			expect(graph.dossiers.map((dossier) => [dossier.id, dossier.number])).toEqual([
				['bibliothek/dossiers/zweites-dossier', 1],
				['bibliothek/dossiers/erstes-dossier', 2],
			])
		})

		it('walks every Dossier as a previous/next sequence in its resolved number order', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'dossier-order-valid'))

			expect(graph.getNext('bibliothek/dossiers/zweites-dossier')?.id).toBe(
				'bibliothek/dossiers/erstes-dossier',
			)
			expect(graph.getPrevious('bibliothek/dossiers/erstes-dossier')?.id).toBe(
				'bibliothek/dossiers/zweites-dossier',
			)
			expect(graph.getPrevious('bibliothek/dossiers/zweites-dossier')).toBeUndefined()
			expect(graph.getNext('bibliothek/dossiers/erstes-dossier')).toBeUndefined()
		})

		it('falls back to the loader order, numbered from 1, when no meta.json exists', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-valid'))

			expect(graph.dossiers.map((dossier) => dossier.number)).toEqual([1])
		})

		it('fails when bibliothek/dossiers/meta.json omits an actual Dossier, naming the file and the ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'dossier-order-missing-child'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('bibliothek', 'dossiers', 'meta.json'))
				expect(validationError.field).toBe('bibliothek/dossiers/zweites-dossier')
				expect(validationError.reason).toMatch(/missing/i)
			}
		})
	})

	describe('Dossier-Eintrag (issue #230)', () => {
		it('gives every Dossier-Eintrag its own URL, number and body, computing the Umfang from them', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-valid'))

			const dossier = graph.getDossier('bibliothek/dossiers/ein-dossier')
			expect(dossier?.inhalt.map((eintrag) => [eintrag.id, eintrag.url, eintrag.number])).toEqual([
				['bibliothek/dossiers/ein-dossier/erste-seite', '/bibliothek/ein-dossier/1', 1],
				['bibliothek/dossiers/ein-dossier/presseartikel', '/bibliothek/ein-dossier/2', 2],
				['bibliothek/dossiers/ein-dossier/zweite-seite', '/bibliothek/ein-dossier/3', 3],
			])
			expect(dossier?.inhalt.every((eintrag) => eintrag.dossierId === dossier.id)).toBe(true)

			const eintrag = graph.getDossierEintrag('bibliothek/dossiers/ein-dossier/presseartikel')
			expect(eintrag?.body).toContain('Testinhalt.')
			expect(eintrag?.quelle).toBe('Beispielzeitung')
			expect(eintrag?.minuten).toBe(10)
			expect(graph.getDossierEintraegeByDossier('bibliothek/dossiers/ein-dossier')).toEqual(
				dossier?.inhalt,
			)
		})

		it('builds a Dossier with no Dossier-Eintrag at all, Umfang empty', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'dossier-order-valid'))

			const dossier = graph.getDossier('bibliothek/dossiers/erstes-dossier')
			expect(dossier?.inhalt).toEqual([])
			expect(dossier?.umfang).toBe('')
			expect(graph.getDossierEintraegeByDossier('bibliothek/dossiers/erstes-dossier')).toEqual([])
		})

		it('orders and numbers Dossier-Einträge by the optional per-Dossier meta.json, Drafts excluded without gaps', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'dossier-eintrag-order-valid'))

			const eintraege = graph.getDossierEintraegeByDossier('bibliothek/dossiers/ein-dossier')
			expect(eintraege.map((eintrag) => [eintrag.id, eintrag.number])).toEqual([
				['bibliothek/dossiers/ein-dossier/zweiter', 1],
				['bibliothek/dossiers/ein-dossier/erster', 2],
			])
		})

		it('walks previous/next within one Dossier, in its resolved meta.json order', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'dossier-eintrag-order-valid'))

			expect(graph.getNext('bibliothek/dossiers/ein-dossier/zweiter')?.id).toBe(
				'bibliothek/dossiers/ein-dossier/erster',
			)
			expect(graph.getPrevious('bibliothek/dossiers/ein-dossier/erster')?.id).toBe(
				'bibliothek/dossiers/ein-dossier/zweiter',
			)
			expect(graph.getPrevious('bibliothek/dossiers/ein-dossier/zweiter')).toBeUndefined()
			expect(graph.getNext('bibliothek/dossiers/ein-dossier/erster')).toBeUndefined()
		})

		it("walks breadcrumbs from a Dossier-Eintrag up to its Dossier, not crossing into another Dossier's", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'dossier-eintrag-order-valid'))

			const breadcrumbs = graph.getBreadcrumbs('bibliothek/dossiers/ein-dossier/erster')
			expect(breadcrumbs.map((link) => link.id)).toEqual([
				'',
				'bibliothek/dossiers/ein-dossier',
				'bibliothek/dossiers/ein-dossier/erster',
			])
		})

		it('falls back to the loader order, numbered from 1, when a Dossier sets no meta.json', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-valid'))

			expect(
				graph
					.getDossierEintraegeByDossier('bibliothek/dossiers/ein-dossier')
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
					path.join('bibliothek', 'dossiers', 'ein-dossier', 'meta.json'),
				)
				expect(validationError.field).toBe('bibliothek/dossiers/ein-dossier/zweiter')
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
					path.join('bibliothek', 'dossiers', 'entwurf-dossier', 'ein-eintrag', 'index.mdx'),
				)
				expect(validationError.field).toBe('(parent)')
				expect(validationError.reason).toContain(
					path.join('bibliothek', 'dossiers', 'entwurf-dossier', 'index.mdx'),
				)
			}
		})
	})

	describe('Mosaik-Baustein order from bibliothek/mosaik-bausteine/meta.json (issue #185)', () => {
		it('orders and numbers Mosaik-Bausteine by the optional meta.json, Drafts excluded without gaps, and walks the same order as previous/next', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'mosaik-baustein-order-valid'))

			expect(graph.mosaikBausteine.map((baustein) => [baustein.id, baustein.number])).toEqual([
				['bibliothek/mosaik-bausteine/zweiter-baustein', 1],
				['bibliothek/mosaik-bausteine/erster-baustein', 2],
			])

			expect(graph.getNext('bibliothek/mosaik-bausteine/zweiter-baustein')?.id).toBe(
				'bibliothek/mosaik-bausteine/erster-baustein',
			)
			expect(graph.getPrevious('bibliothek/mosaik-bausteine/erster-baustein')?.id).toBe(
				'bibliothek/mosaik-bausteine/zweiter-baustein',
			)
			expect(graph.getPrevious('bibliothek/mosaik-bausteine/zweiter-baustein')).toBeUndefined()
			expect(graph.getNext('bibliothek/mosaik-bausteine/erster-baustein')).toBeUndefined()
		})

		it('falls back to the loader order, numbered from 1, when no meta.json exists', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'mosaik-baustein-label'))

			expect(graph.mosaikBausteine.map((baustein) => baustein.number)).toEqual([1])
		})

		it('fails when bibliothek/mosaik-bausteine/meta.json omits an actual Mosaik-Baustein, naming the file and the ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'mosaik-baustein-order-missing-child'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('bibliothek', 'mosaik-bausteine', 'meta.json'))
				expect(validationError.field).toBe('bibliothek/mosaik-bausteine/zweiter-baustein')
				expect(validationError.reason).toMatch(/missing/i)
			}
		})
	})

	describe('Chronik (issue #190)', () => {
		it("validates a Chronik-Eintrag's dossierId reference", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'chronik-eintraege-valid'))

			expect(graph.getSeite('chronik')?.eintraege).toEqual([
				{
					jahr: 1920,
					typ: 'Projekt',
					meta: 'Platzhalter-Meta.',
					titel: 'Erster Eintrag',
					text: 'Erster Eintrag.',
					dossierId: 'bibliothek/dossiers/ein-dossier',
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
				expect(validationError.file).toBe(path.join('chronik', 'index.mdx'))
				expect(validationError.field).toBe('eintraege')
				expect(validationError.reason).toContain('bibliothek/dossiers/nicht-vorhanden')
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
					action: { kind: 'ereignis', href: '/chronik/ein-ereignis' },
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
					action: { kind: 'ereignis', href: '/chronik/ein-ereignis' },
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
					action: { kind: 'ereignis', href: '/chronik/ein-ereignis' },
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
				href: graph.getDossier('bibliothek/dossiers/ein-dossier')?.url,
			})
			expect(zweiterEintrag?.action).toBeUndefined()
		})
	})

	describe('Kapitel and Abschnitt', () => {
		it("derives a Kapitel's number and URL from its Viertel's number", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'leitthema-valid'))

			expect(graph.kapitel.map((kapitel) => kapitel.id)).toEqual([
				'leitthema/erstes-kapitel',
				'leitthema/zweites-kapitel',
			])

			const erstes = graph.getKapitel('leitthema/erstes-kapitel')
			expect(erstes?.viertelId).toBe('stadt/erste-viertel')
			expect(erstes?.number).toBe(1)
			expect(erstes?.url).toBe('/stadt/erste-viertel/kapitel-1')

			const zweites = graph.getKapitelByViertel('stadt/zweite-viertel')
			expect(zweites?.id).toBe('leitthema/zweites-kapitel')
			expect(zweites?.number).toBe(2)
			expect(zweites?.url).toBe('/stadt/zweite-viertel/kapitel-2')

			const kapitelViertel = zweites && graph.getViertelOfKapitel(zweites)
			expect(kapitelViertel?.id).toBe('stadt/zweite-viertel')
		})

		it('accepts an optional Untertitel on a Kapitel and Leitsatz/Jahr on an Abschnitt', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'leitthema-valid'))

			expect(graph.getKapitel('leitthema/erstes-kapitel')?.untertitel).toBe(
				'Platzhalter-Untertitel.',
			)
			expect(graph.getKapitel('leitthema/zweites-kapitel')?.untertitel).toBeUndefined()

			const abschnitt = graph.getAbschnitt('leitthema/erstes-kapitel/erster-abschnitt')
			expect(abschnitt?.leitsatz).toBe('Platzhalter-Leitsatz.')
			expect(abschnitt?.jahr).toBe(1996)
			expect(
				graph.getAbschnitt('leitthema/erstes-kapitel/zweiter-abschnitt')?.leitsatz,
			).toBeUndefined()
		})

		it("changes a Kapitel's number when the Viertel order changes", () => {
			const valid = buildContentGraph(path.join(fixturesDir, 'leitthema-valid'))
			const reordered = buildContentGraph(path.join(fixturesDir, 'leitthema-reordered-viertel'))

			// erstes-kapitel references stadt/erste-viertel in both fixtures; only
			// the Viertel order file differs (erste-viertel is 1st in leitthema-valid,
			// 2nd in leitthema-reordered-viertel).
			expect(valid.getKapitel('leitthema/erstes-kapitel')?.number).toBe(1)
			expect(reordered.getKapitel('leitthema/erstes-kapitel')?.number).toBe(2)
			expect(reordered.getKapitel('leitthema/erstes-kapitel')?.url).toBe(
				'/stadt/erste-viertel/kapitel-2',
			)
		})

		it('fails when a Kapitel references a missing Viertel, naming the file, field and ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'leitthema-missing-viertel'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('leitthema', 'verwaistes-kapitel', 'index.mdx'))
				expect(validationError.field).toBe('viertelId')
				expect(validationError.reason).toContain('stadt/nichtvorhanden')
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
				expect(validationError.reason).toContain('stadt/erste-viertel')
			}
		})

		it('numbers an Abschnitt as its Kapitel\'s number and its position, e.g. "1.2"', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'leitthema-valid'))

			const abschnitte = graph.getAbschnitteByKapitel('leitthema/erstes-kapitel')
			expect(abschnitte.map((abschnitt) => abschnitt.id)).toEqual([
				'leitthema/erstes-kapitel/erster-abschnitt',
				'leitthema/erstes-kapitel/zweiter-abschnitt',
			])
			expect(abschnitte.map((abschnitt) => abschnitt.number)).toEqual(['1.1', '1.2'])
			expect(abschnitte.map((abschnitt) => abschnitt.url)).toEqual([
				'/stadt/erste-viertel/kapitel-1/1',
				'/stadt/erste-viertel/kapitel-1/2',
			])

			const zweitesKapitel = graph.getAbschnitteByKapitel('leitthema/zweites-kapitel')
			expect(zweitesKapitel.map((abschnitt) => abschnitt.number)).toEqual(['2.1', '2.2'])
		})

		it('derives the Abschnitt count from the resolved list, never from a written field', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'leitthema-valid'))

			expect(graph.getAbschnitteByKapitel('leitthema/erstes-kapitel')).toHaveLength(2)
			expect(graph.getKapitel('leitthema/erstes-kapitel')).not.toHaveProperty('abschnitte')
		})

		it('crosses from the last Abschnitt of one Kapitel to the first of the next, in Kapitel number order', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'leitthema-valid'))

			expect(graph.getNext('leitthema/erstes-kapitel/zweiter-abschnitt')).toEqual({
				id: 'leitthema/zweites-kapitel/erster-abschnitt',
				url: '/stadt/zweite-viertel/kapitel-2/1',
				title: 'Erster Abschnitt',
			})
			expect(graph.getPrevious('leitthema/zweites-kapitel/erster-abschnitt')).toEqual({
				id: 'leitthema/erstes-kapitel/zweiter-abschnitt',
				url: '/stadt/erste-viertel/kapitel-1/2',
				title: 'Zweiter Abschnitt',
			})

			expect(graph.getPrevious('leitthema/erstes-kapitel/erster-abschnitt')).toBeUndefined()
			expect(graph.getNext('leitthema/zweites-kapitel/zweiter-abschnitt')).toBeUndefined()
		})

		it("fails when a Kapitel's Abschnitt order lists an unknown ID, naming the file and the ID", () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'leitthema-abschnitt-order-unknown-id'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('leitthema', 'erstes-kapitel', 'meta.json'))
				expect(validationError.field).toBe('leitthema/erstes-kapitel/nichtvorhanden')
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
				expect(validationError.file).toBe(path.join('leitthema', 'erstes-kapitel', 'meta.json'))
				expect(validationError.field).toBe('leitthema/erstes-kapitel/zweiter-abschnitt')
				expect(validationError.reason).toMatch(/missing/i)
			}
		})
	})

	describe('Rundgang and Station', () => {
		it("numbers a Rundgang's Stationen from 0 when the first stands at the Zentrum", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-valid'))

			const stationen = graph.getStationenByRundgang('rundgaenge/besuch-im-zentrum')
			expect(stationen.map((station) => station.id)).toEqual([
				'rundgaenge/besuch-im-zentrum/station-zentrum',
				'rundgaenge/besuch-im-zentrum/station-eins',
				'rundgaenge/besuch-im-zentrum/station-zwei',
			])
			expect(stationen.map((station) => station.number)).toEqual([0, 1, 2])
			expect(stationen.map((station) => station.url)).toEqual([
				'/rundgaenge/besuch-im-zentrum/0',
				'/rundgaenge/besuch-im-zentrum/1',
				'/rundgaenge/besuch-im-zentrum/2',
			])
		})

		it("numbers a Rundgang's Stationen from 1 when the first stands at a Viertel", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-valid'))

			const stationen = graph.getStationenByRundgang('rundgaenge/ohne-zentrum')
			expect(stationen.map((station) => station.number)).toEqual([1, 2])
			expect(stationen.map((station) => station.url)).toEqual([
				'/rundgaenge/ohne-zentrum/1',
				'/rundgaenge/ohne-zentrum/2',
			])
		})

		it("derives a Rundgang's Stationen count and duration from its Stationen, never from a written field", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-valid'))

			const besuch = graph.getRundgang('rundgaenge/besuch-im-zentrum')
			// station-zentrum and station-eins are short bodies (1 Min. each);
			// station-zwei's 201-word body rounds up to 2 Min. — 1 + 1 + 2 = 4,
			// proving the duration is a real sum, not stationenCount * 1.
			expect(besuch?.stationenCount).toBe(3)
			expect(besuch?.durationMinutes).toBe(4)
			expect(besuch).not.toHaveProperty('stationen')
		})

		it("derives a Rundgang's route from its Stationen's Orte, skipping a Station that stands at none", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-route-valid'))

			const gemischt = graph.getRundgang('rundgaenge/gemischt')
			// station-a (Zentrum), station-b (no Ort), station-c (Erstes Viertel):
			// station-b contributes nothing, the other two keep their own order.
			expect(gemischt?.routeOrte).toEqual(['Zentrum', 'Erstes Viertel'])
		})

		it('derives an empty route for a Rundgang whose Stationen stand at no Ort at all', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-route-valid'))

			const ohneOrt = graph.getRundgang('rundgaenge/ohne-ort')
			expect(ohneOrt?.routeOrte).toEqual([])
			expect(ohneOrt?.stationenCount).toBe(1)
		})

		it('derives the Stationen set at a Viertel or the Zentrum from the references, never from the Ort itself', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-valid'))

			expect(graph.getStationenByOrt('stadt/zentrum').map((station) => station.id)).toEqual([
				'rundgaenge/besuch-im-zentrum/station-zentrum',
			])
			expect(graph.getStationenByOrt('stadt/erste-viertel').map((station) => station.id)).toEqual([
				'rundgaenge/besuch-im-zentrum/station-eins',
				'rundgaenge/ohne-zentrum/station-a',
			])
			expect(graph.getViertel('stadt/erste-viertel')).not.toHaveProperty('stationen')
		})

		it('keeps previous/next within one Rundgang, never crossing into another', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-valid'))

			expect(graph.getNext('rundgaenge/besuch-im-zentrum/station-zentrum')).toEqual({
				id: 'rundgaenge/besuch-im-zentrum/station-eins',
				url: '/rundgaenge/besuch-im-zentrum/1',
				title: 'Erste Station',
			})
			expect(graph.getPrevious('rundgaenge/besuch-im-zentrum/station-zentrum')).toBeUndefined()
			expect(graph.getNext('rundgaenge/besuch-im-zentrum/station-zwei')).toBeUndefined()

			// ohne-zentrum's first Station has no previous, even though
			// besuch-im-zentrum's own Stationen come right before it in the list.
			expect(graph.getPrevious('rundgaenge/ohne-zentrum/station-a')).toBeUndefined()
		})

		it('fails when a Station references a missing Viertel, naming the file, field and ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'rundgang-missing-ort'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(
					path.join('rundgaenge', 'verwaister-rundgang', 'verwaiste-station', 'index.mdx'),
				)
				expect(validationError.field).toBe('ortId')
				expect(validationError.reason).toContain('stadt/nichtvorhanden')
			}
		})

		it("fails when a Rundgang's Station order lists an unknown ID, naming the file and the ID", () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'rundgang-station-order-unknown-id'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('rundgaenge', 'einziger-rundgang', 'meta.json'))
				expect(validationError.field).toBe('rundgaenge/einziger-rundgang/nichtvorhanden')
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
				expect(validationError.file).toBe(path.join('rundgaenge', 'einziger-rundgang', 'meta.json'))
				expect(validationError.field).toBe('rundgaenge/einziger-rundgang/zweite-station')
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
				expect(validationError.file).toBe(path.join('rundgaenge', 'einziger-rundgang', 'meta.json'))
				expect(validationError.reason).toMatch(/no station/i)
			}
		})

		it('builds a Station without an ortId, and passes leitsatz, kennzeichen and lage through unchanged (issue #116)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-optional-fields-valid'))

			const rundgang = graph.getRundgang('rundgaenge/mit-allem')
			expect(rundgang?.leitsatz).toBe('Platzhalter-Leitsatz für den Rundgang.')
			expect(rundgang?.kennzeichen).toBe('Einstieg')
			expect(rundgang?.themaId).toBe('themen/ein-thema')

			const stationen = graph.getStationenByRundgang('rundgaenge/mit-allem')
			const mitOrt = stationen.find((station) => station.id === 'rundgaenge/mit-allem/mit-ort')
			const ohneOrt = stationen.find((station) => station.id === 'rundgaenge/mit-allem/ohne-ort')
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
				expect(validationError.file).toBe(path.join('rundgaenge', 'r', 'index.mdx'))
				expect(validationError.field).toBe('themaId')
				expect(validationError.reason).toContain('themen/nicht-vorhanden')
			}
		})

		it('fails when a Rundgang references a Draft Thema, naming both files', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'rundgang-thema-draft'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('rundgaenge', 'r', 'index.mdx'))
				expect(validationError.field).toBe('themaId')
				expect(validationError.reason).toContain(path.join('themen', 'entwurf', 'index.mdx'))
			}
		})

		it('numbers a Rundgang by its 1-based position in rundgaenge/meta.json', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-valid'))

			expect(graph.getRundgang('rundgaenge/besuch-im-zentrum')?.number).toBe(1)
			expect(graph.getRundgang('rundgaenge/ohne-zentrum')?.number).toBe(2)
		})

		it('derives "Station n von N" and the remaining time from the current Station on', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-valid'))

			// besuch-im-zentrum: Stationen 0–8… here 0–2, so "von" is 2 (the last
			// Station's own number); reading times 1 + 1 + 2 Min. (see the
			// stationenCount/durationMinutes test above), so the remaining time
			// sums the current and every following Station.
			const besuch = graph.getStationenByRundgang('rundgaenge/besuch-im-zentrum')
			expect(besuch.map((station) => station.lastNumber)).toEqual([2, 2, 2])
			expect(besuch.map((station) => station.remainingMinutes)).toEqual([4, 3, 2])

			// ohne-zentrum: Stationen 1–2, "von" is 2; reading times 1 + 1 Min.
			const ohne = graph.getStationenByRundgang('rundgaenge/ohne-zentrum')
			expect(ohne.map((station) => station.lastNumber)).toEqual([2, 2])
			expect(ohne.map((station) => station.remainingMinutes)).toEqual([2, 1])
		})
	})

	describe('Rundgang order (issue #116)', () => {
		it('fails when rundgaenge/meta.json is missing, naming the file', () => {
			expect.assertions(3)

			try {
				buildContentGraph(path.join(fixturesDir, 'rundgaenge-order-missing-file'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('rundgaenge', 'meta.json'))
				expect(validationError.reason).toMatch(/not found/i)
			}
		})

		it('fails when rundgaenge/meta.json lists an unknown ID, naming the file and the ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'rundgaenge-order-unknown-id'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('rundgaenge', 'meta.json'))
				expect(validationError.field).toBe('rundgaenge/nicht-vorhanden')
				expect(validationError.reason).toMatch(/no matching/i)
			}
		})

		it('fails when rundgaenge/meta.json lists an ID more than once, naming the file and the ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'rundgaenge-order-duplicate'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('rundgaenge', 'meta.json'))
				expect(validationError.field).toBe('rundgaenge/ein-rundgang')
				expect(validationError.reason).toMatch(/more than once/i)
			}
		})

		it('fails when rundgaenge/meta.json omits an actual Rundgang, naming the file and the ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'rundgaenge-order-missing-child'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('rundgaenge', 'meta.json'))
				expect(validationError.field).toBe('rundgaenge/zweiter-rundgang')
				expect(validationError.reason).toMatch(/missing/i)
			}
		})

		it('numbers Rundgänge and links their previous/next by rundgaenge/meta.json order, not file order', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-order-valid'))

			// The folder names read "erste" before "zweite", but the order file
			// lists "zweite" first — the resolved order follows it, not the names.
			expect(graph.getRundgang('rundgaenge/zweite')?.number).toBe(1)
			expect(graph.getRundgang('rundgaenge/erste')?.number).toBe(2)
			expect(graph.getNext('rundgaenge/zweite')?.id).toBe('rundgaenge/erste')
			expect(graph.getPrevious('rundgaenge/erste')?.id).toBe('rundgaenge/zweite')
		})
	})

	describe('Schauen Rundgang (issue #95)', () => {
		it('picks the first Rundgang, in rundgaenge order, with a Station at that Ort', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'schauen-rundgang-valid'))

			// mit-erstem has a Station in both rundgang-a and rundgang-b; the
			// earlier one in `rundgaenge` order wins.
			expect(graph.getSchauenRundgang('stadt/mit-erstem')?.id).toBe('rundgaenge/rundgang-a')
		})

		it('skips a Rundgang without a matching Station and picks the next one that has it', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'schauen-rundgang-valid'))

			// mit-zweitem has no Station in rundgang-a, only in rundgang-b.
			expect(graph.getSchauenRundgang('stadt/mit-zweitem')?.id).toBe('rundgaenge/rundgang-b')
		})

		it('is undefined for an Ort no Rundgang visits', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'schauen-rundgang-valid'))

			expect(graph.getSchauenRundgang('stadt/ohne')).toBeUndefined()
		})

		it('follows rundgaenge/meta.json order, not file order (issue #116)', () => {
			// Same fixture as schauen-rundgang-valid, except rundgaenge/meta.json
			// lists rundgang-b before rundgang-a — the opposite of their folder
			// names' own order, which both this and schauen-rundgang-valid share.
			const graph = buildContentGraph(path.join(fixturesDir, 'schauen-rundgang-reordered'))

			expect(graph.getSchauenRundgang('stadt/mit-erstem')?.id).toBe('rundgaenge/rundgang-b')
		})
	})

	describe('Schauen Station (issue #97)', () => {
		it("resolves the Ort's own Station on its Schauen Rundgang", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'schauen-rundgang-valid'))

			expect(graph.getSchauenStation('stadt/mit-erstem')?.id).toBe(
				'rundgaenge/rundgang-a/station-erstem',
			)
		})

		it('is undefined for an Ort no Rundgang visits', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'schauen-rundgang-valid'))

			expect(graph.getSchauenStation('stadt/ohne')).toBeUndefined()
		})
	})

	describe('Schauen Gangart lookup (issue #248)', () => {
		it("pairs the Ort's own Station with its Schauen Rundgang", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'schauen-rundgang-valid'))

			const gangart = graph.getSchauenGangart('stadt/mit-erstem')
			expect(gangart?.station.id).toBe('rundgaenge/rundgang-a/station-erstem')
			expect(gangart?.rundgang.id).toBe('rundgaenge/rundgang-a')
		})

		it('is undefined for an Ort no Rundgang visits', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'schauen-rundgang-valid'))

			expect(graph.getSchauenGangart('stadt/ohne')).toBeUndefined()
		})
	})

	describe('Start', () => {
		it('parses tagline, heading, intro and zitat, zitat with its optional zusatz (issue #129)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'start-optional-fields-valid'))

			const start = graph.getSeite('')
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

			expect(graph.getSeite('')?.zitat).toEqual({
				text: 'Ein Zitat ohne Zusatz.',
				quelle: 'Eine Testperson',
			})
		})

		it('parses tagline, heading, intro and zitat as optional; existing content without them still builds (issue #129)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'valid'))

			const start = graph.getSeite('')
			expect(start?.tagline).toBeUndefined()
			expect(start?.heading).toBeUndefined()
			expect(start?.intro).toBeUndefined()
			expect(start?.zitat).toBeUndefined()
		})

		it("resolves bibliothekIds to the Bibliothek documents they reference, numbered as bibliothekEintraege's own entries (issue #192)", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'start-bibliothek-valid'))

			const start = graph.getSeite('')
			const aufsatz = graph.getAufsatz('bibliothek/aufsaetze/ein-aufsatz')
			const dossier = graph.getDossier('bibliothek/dossiers/ein-dossier')
			if (!aufsatz || !dossier) throw new Error('fixture missing a Bibliothek document')

			expect(start?.bibliothekIds).toEqual([
				'bibliothek/aufsaetze/ein-aufsatz',
				'bibliothek/dossiers/ein-dossier',
			])
			expect(start?.bibliothek).toEqual([
				{ nummer: 1, kind: 'aufsatz', document: aufsatz },
				{ nummer: 2, kind: 'dossier', document: dossier },
			])
		})

		it('accepts an empty bibliothekIds and resolves it to no Bibliothek entries (issue #192)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'start-bibliothek-empty'))

			const start = graph.getSeite('')
			expect(start?.bibliothekIds).toEqual([])
			expect(start?.bibliothek).toEqual([])
		})

		it('parses bibliothekIds as optional; existing content without it still builds (issue #192)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'valid'))

			const start = graph.getSeite('')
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
				expect(validationError.file).toBe('index.mdx')
				expect(validationError.field).toBe('bibliothekIds')
				expect(validationError.reason).toContain('bibliothek/aufsaetze/nicht-vorhanden')
			}
		})

		it('fails when the Startseite references a Draft Bibliothek document in bibliothekIds, naming both files', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'start-bibliothek-draft'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe('index.mdx')
				expect(validationError.field).toBe('bibliothekIds')
				expect(validationError.reason).toContain(
					path.join('bibliothek', 'aufsaetze', 'entwurf', 'index.mdx'),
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
				expect(validationError.file).toBe('index.mdx')
				expect(validationError.field).toBe('bibliothekIds')
				expect(validationError.reason).toContain(
					path.join('bibliothek', 'aufsaetze', 'entwurf', 'index.mdx'),
				)
			}
		})
	})

	describe('Thema', () => {
		it('resolves the Leitthema and a Themen-Ort to their ID and URL', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-valid'))

			expect(graph.themen.map((thema) => thema.id)).toEqual([
				'themen/ein-themen-ort',
				'themen/eine-welt-fuer-morgen',
			])

			const leitthema = graph.getThema('themen/eine-welt-fuer-morgen')
			expect(leitthema?.url).toBe('/themen/eine-welt-fuer-morgen')
			expect(leitthema?.kapitelId).toBeUndefined()

			const themenOrt = graph.getThema('themen/ein-themen-ort')
			expect(themenOrt?.url).toBe('/themen/ein-themen-ort')
			expect(themenOrt?.kapitelId).toBe('leitthema/erstes-kapitel')
		})

		it("derives a Kapitel's Themen-Ort from the reference, never restated on the Kapitel itself", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-valid'))

			expect(graph.getThemenByKapitel('leitthema/erstes-kapitel').map((thema) => thema.id)).toEqual(
				['themen/ein-themen-ort'],
			)
			expect(graph.getKapitel('leitthema/erstes-kapitel')).not.toHaveProperty('themen')
		})

		it("exposes the Leitthema for a Viertel's Bild-Hero badge (issue #96) without a stored field on the Viertel or its Kapitel", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-valid'))

			expect(graph.leitthema?.id).toBe('themen/eine-welt-fuer-morgen')

			const viertel = graph.getViertel('stadt/erste-viertel')
			const kapitel = viertel && graph.getKapitelByViertel(viertel.id)
			expect(kapitel?.id).toBe('leitthema/erstes-kapitel')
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
				expect(validationError.file).toBe(path.join('themen', 'verwaister-themen-ort', 'index.mdx'))
				expect(validationError.field).toBe('kapitelId')
				expect(validationError.reason).toContain('leitthema/nichtvorhanden')
			}
		})

		it('fails when a Themen-Ort sets zitat, naming the file and field', () => {
			expect.assertions(3)

			try {
				buildContentGraph(path.join(fixturesDir, 'thema-zitat-on-themen-ort'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('themen', 'mein-themen-ort', 'index.mdx'))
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
				expect(validationError.file).toBe(path.join('themen', 'mein-leitthema', 'index.mdx'))
				expect(validationError.field).toBe('weiterfuehrendIds')
			}
		})

		it('parses zitat without its optional zusatz (issue #124)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-zitat-no-zusatz'))

			expect(graph.getThema('themen/mein-leitthema')?.zitat).toEqual({
				text: 'Ein Zitat ohne Zusatz.',
				quelle: 'Eine Testperson',
			})
		})

		it('parses leitsatz and zitat as optional; existing content without them still builds (issue #124)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-optional-fields-valid'))

			const leitthema = graph.getThema('themen/eine-welt-fuer-morgen')
			expect(leitthema?.leitsatz).toBe('Platzhalter-Leitsatz des Leitthemas.')
			expect(leitthema?.zitat).toEqual({
				text: 'Ein Zitat für Tests.',
				quelle: 'Eine Testperson',
				zusatz: 'Eine Testrolle',
			})

			const anfang = graph.getThema('themen/anfang-im-weg')
			expect(anfang?.leitsatz).toBeUndefined()
			expect(anfang?.zitat).toBeUndefined()
			expect(anfang?.weiterfuehrend).toBeUndefined()
		})

		it('parses teaser as optional; a Thema without one builds with teaser undefined (issue #149)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-optional-fields-valid'))

			expect(graph.getThema('themen/eine-welt-fuer-morgen')?.teaser).toBe(
				'Platzhalter-Teaser des Leitthemas.',
			)
			expect(graph.getThema('themen/anfang-im-weg')?.teaser).toBeUndefined()
		})

		it("translates a Thema's teaser (issue #149)", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'translation-thema-valid'), {
				locales: ['xx'],
			})

			expect(graph.getThema('themen/eine-welt-fuer-morgen')?.teaser).toBe('Platzhalter-Teaser.')
			expect(graph.getThema('themen/eine-welt-fuer-morgen', 'xx')?.teaser).toBe(
				'Translated teaser.',
			)
		})

		it("resolves weiterfuehrendIds to the target Aufsatz's label and description, and the URL from the graph (issue #124)", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-optional-fields-valid'))

			const themenOrt = graph.getThema('themen/zuletzt-im-weg')
			expect(themenOrt?.weiterfuehrendIds).toEqual(['bibliothek/aufsaetze/mein-aufsatz'])
			expect(themenOrt?.weiterfuehrend).toEqual([
				{
					label: 'Aufsatz',
					description: 'Die Beschreibung des Aufsatzes.',
					url: '/bibliothek/mein-aufsatz',
				},
			])
		})

		it('accepts an empty weiterfuehrendIds and resolves it to no Aufsätze (issue #125)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-weiterfuehrend-empty'))

			const themenOrt = graph.getThema('themen/mein-themen-ort')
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
				expect(validationError.file).toBe(path.join('themen', 'mein-themen-ort', 'index.mdx'))
				expect(validationError.field).toBe('weiterfuehrendIds')
				expect(validationError.reason).toContain('bibliothek/aufsaetze/nicht-vorhanden')
			}
		})

		it('fails when a Themen-Ort references a Draft Aufsatz in weiterfuehrendIds, naming both files', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'thema-weiterfuehrend-draft'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('themen', 'mein-themen-ort', 'index.mdx'))
				expect(validationError.field).toBe('weiterfuehrendIds')
				expect(validationError.reason).toContain(
					path.join('bibliothek', 'aufsaetze', 'entwurf', 'index.mdx'),
				)
			}
		})

		it("derives a Themen-Ort's Viertel and branch Kapitel, number included, from kapitelId alone (issue #124)", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-optional-fields-valid'))

			const themenOrt = graph.getThema('themen/zuletzt-im-weg')
			const kapitel = themenOrt?.kapitelId ? graph.getKapitel(themenOrt.kapitelId) : undefined
			expect(kapitel?.id).toBe('leitthema/erstes-kapitel')
			expect(kapitel?.number).toBe(1)

			const viertel = kapitel && graph.getViertel(kapitel.viertelId)
			expect(viertel?.id).toBe('stadt/erste-viertel')
			expect(themenOrt).not.toHaveProperty('viertel')
			expect(themenOrt).not.toHaveProperty('kapitelNumber')
		})

		it('orders Themen for the Ortsleiste as the Leitthema, then Themen-Orte by branch Kapitel number, no wrap-around, exposed as previous/next (issue #124)', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-optional-fields-valid'))

			expect(graph.getPrevious('themen/eine-welt-fuer-morgen')).toBeUndefined()
			expect(graph.getNext('themen/eine-welt-fuer-morgen')?.id).toBe('themen/zuletzt-im-weg')

			expect(graph.getPrevious('themen/zuletzt-im-weg')?.id).toBe('themen/eine-welt-fuer-morgen')
			expect(graph.getNext('themen/zuletzt-im-weg')?.id).toBe('themen/anfang-im-weg')

			expect(graph.getPrevious('themen/anfang-im-weg')?.id).toBe('themen/zuletzt-im-weg')
			expect(graph.getNext('themen/anfang-im-weg')).toBeUndefined()

			expect(graph.themenOrte.map((thema) => thema.id)).toEqual([
				'themen/zuletzt-im-weg',
				'themen/anfang-im-weg',
			])

			// graph.themen itself keeps the folders' own read order (issue #82),
			// unaffected by the Ortsleiste order above.
			expect(graph.themen.map((thema) => thema.id)).toEqual([
				'themen/anfang-im-weg',
				'themen/eine-welt-fuer-morgen',
				'themen/zuletzt-im-weg',
			])
		})
	})

	describe('Lesen Gangart lookup (issue #248)', () => {
		it("pairs a Viertel's own Kapitel with the Leitthema", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-valid'))

			const gangart = graph.getLesenGangart('stadt/erste-viertel')
			expect(gangart?.kapitel.id).toBe('leitthema/erstes-kapitel')
			expect(gangart?.leitthema.id).toBe('themen/eine-welt-fuer-morgen')
		})

		it('is undefined for an Ort with no Kapitel of its own', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'thema-valid'))

			expect(graph.getLesenGangart('stadt/zentrum')).toBeUndefined()
		})

		it('is undefined while the graph has no Leitthema, even with a Kapitel', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'leitthema-valid'))

			expect(graph.leitthema).toBeUndefined()
			expect(graph.getLesenGangart('stadt/erste-viertel')).toBeUndefined()
		})
	})

	describe('Body (issue #35)', () => {
		it('resolves a <ViertelTeaser id> and a relative image against the content graph', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'body-valid'))

			expect(graph.getViertel('stadt/erste-viertel')?.leitsatz).toBe('Platzhalter-Leitsatz.')
			expect(graph.bodyImages).toEqual(['foto.svg'])
		})

		it('fails a <ViertelTeaser id> that points to an unknown Viertel, naming the file and the ID', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'body-viertel-teaser-unknown-id'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe('index.mdx')
				expect(validationError.field).toBe('ViertelTeaser.id')
				expect(validationError.reason).toContain('stadt/nichtvorhanden')
			}
		})

		it('fails a relative body image that does not exist, naming the file and the path', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'body-image-missing'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe('index.mdx')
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

			const german = graph.getViertel('stadt/erste-viertel')
			const translated = graph.getViertel('stadt/erste-viertel', 'xx')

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
			expect(translated?.url).toBe('/xx/stadt/translated-viertel')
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
			).toEqual(['stadt/erste-viertel'])

			const resolved = graph.resolveUrl('/xx/stadt/translated-viertel')
			expect(resolved?.kind).toBe('viertel')
			expect(resolved?.document.id).toBe('stadt/erste-viertel')
			expect(resolved?.locale).toBe('xx')

			// The German Viertel's own URL is unaffected by the translation.
			const german = graph.resolveUrl('/stadt/erste-viertel')
			expect(german?.kind).toBe('viertel')
			expect(german?.locale).toBeUndefined()
		})

		it('falls back to the German document when a locale has no translation', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'translation-valid'), {
				locales: ['xx'],
			})

			const fallback = graph.getSeite('ohne-uebersetzung', 'xx')
			expect(fallback?.title).toBe('Ohne Übersetzung')
			expect(fallback?.description).toBe('Platzhalter für Tests.')
			expect(fallback?.body).toContain('Deutscher Testinhalt.')
			expect(fallback?.url).toBe('/xx/ohne-uebersetzung')
		})

		it('uses a translated slug for a prefixed localized URL, and the translated body', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'translation-valid'), {
				locales: ['xx'],
			})

			const translated = graph.getSeite('mit-uebersetzung', 'xx')
			expect(translated?.title).toBe('With translation')
			expect(translated?.description).toBe('Placeholder for tests.')
			expect(translated?.body).toContain('Translated body.')
			expect(translated?.url).toBe('/xx/with-translation')

			// The German document and its URL are unaffected by the translation.
			const german = graph.getSeite('mit-uebersetzung')
			expect(german?.title).toBe('Mit Übersetzung')
			expect(german?.body).toContain('Deutscher Testinhalt.')
			expect(german?.url).toBe('/mit-uebersetzung')
		})

		it("uses a translated slug for the root Seite's own prefixed URL, instead of dropping it", () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'translation-valid'), {
				locales: ['xx'],
			})

			const translated = graph.getSeite('', 'xx')
			expect(translated?.url).toBe('/xx/start')
		})

		it('has no configured locales, and no prefixed Seiten, by default', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'valid'))

			expect(graph.locales).toEqual([])
			expect(graph.getLocalizedDocuments('xx')).toEqual([])
			expect(graph.getSeite('kontakt', 'xx')).toBeUndefined()
		})

		it('fails when a translation sets a non-translatable field, naming the file and the field', () => {
			expect.assertions(4)

			try {
				buildContentGraph(path.join(fixturesDir, 'translation-invalid-field'), { locales: ['xx'] })
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe('index.xx.mdx')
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
			expect(production.getRundgang('rundgaenge/r-a')?.draft).toBe(false)
		})

		it('hides a Draft of every type from the production lists and getters, and shows it in dev', () => {
			expect(ids(production.viertel)).toEqual(['stadt/v-a', 'stadt/v-c'])
			expect(ids(dev.viertel)).toEqual(['stadt/v-a', 'stadt/v-b', 'stadt/v-c'])
			expect(production.getViertel('stadt/v-b')).toBeUndefined()
			expect(dev.getViertel('stadt/v-b')?.draft).toBe(true)

			expect(ids(production.aufsaetze)).toEqual(['bibliothek/aufsaetze/a-pub'])
			expect(ids(dev.aufsaetze)).toHaveLength(3)
			expect(production.getAufsatz('bibliothek/aufsaetze/a-draft')).toBeUndefined()

			expect(ids(production.kapitel)).toEqual(['leitthema/k-a'])
			expect(ids(dev.kapitel)).toEqual(['leitthema/k-a', 'leitthema/k-b'])
			expect(ids(production.themen)).toEqual(['themen/t-ort', 'themen/t-pub'])
			expect(ids(dev.themen)).toHaveLength(3)
			expect(ids(production.rundgaenge)).toEqual(['rundgaenge/r-a'])
			expect(ids(dev.rundgaenge)).toEqual(['rundgaenge/r-a', 'rundgaenge/r-b'])
			expect(production.getAbschnitt('leitthema/k-a/ab-2')).toBeUndefined()
			expect(production.getStation('rundgaenge/r-a/s-2')).toBeUndefined()
		})

		it('numbers the published Viertel without gaps, and a Draft takes its number in dev only', () => {
			expect(production.viertel.map((item) => item.number)).toEqual([1, 2])
			expect(production.getViertel('stadt/v-c')?.number).toBe(2)
			expect(production.getViertel('stadt/v-c')?.url).toBe('/stadt/v-c')
			expect(dev.getViertel('stadt/v-c')?.number).toBe(3)
		})

		it('counts Abschnitte and numbers them without gaps, leaving a Draft out', () => {
			const abschnitte = production.getAbschnitteByKapitel('leitthema/k-a')
			expect(ids(abschnitte)).toEqual(['leitthema/k-a/ab-1', 'leitthema/k-a/ab-3'])
			expect(abschnitte.map((item) => item.number)).toEqual(['1.1', '1.2'])
			expect(abschnitte.map((item) => item.url)).toEqual([
				'/stadt/v-a/kapitel-1/1',
				'/stadt/v-a/kapitel-1/2',
			])
			expect(dev.getAbschnitteByKapitel('leitthema/k-a').map((item) => item.number)).toEqual([
				'1.1',
				'1.2',
				'1.3',
			])
			expect(production.getAbschnitteByKapitel('leitthema/k-b')).toEqual([])
		})

		it('counts Stationen and numbers them from the Zentrum without gaps, leaving a Draft out', () => {
			const rundgang = production.getRundgang('rundgaenge/r-a')
			expect(rundgang?.stationenCount).toBe(2)
			const stationen = production.getStationenByRundgang('rundgaenge/r-a')
			expect(stationen.map((item) => item.number)).toEqual([0, 1])
			expect(stationen.map((item) => item.url)).toEqual(['/rundgaenge/r-a/0', '/rundgaenge/r-a/1'])
			expect(dev.getRundgang('rundgaenge/r-a')?.stationenCount).toBe(3)
			expect(production.getStationenByRundgang('rundgaenge/r-b')).toEqual([])
		})

		it('hides a Draft from the related lists', () => {
			expect(ids(production.getAufsaetzeByViertel('stadt/v-a'))).toEqual([
				'bibliothek/aufsaetze/a-pub',
			])
			expect(ids(dev.getAufsaetzeByViertel('stadt/v-a'))).toEqual([
				'bibliothek/aufsaetze/a-draft',
				'bibliothek/aufsaetze/a-pub',
			])
			expect(ids(production.getStationenByOrt('stadt/v-a'))).toEqual(['rundgaenge/r-a/s-3'])
			expect(ids(dev.getStationenByOrt('stadt/v-a'))).toEqual([
				'rundgaenge/r-a/s-2',
				'rundgaenge/r-a/s-3',
			])
			expect(ids(production.getThemenByKapitel('leitthema/k-a'))).toEqual(['themen/t-ort'])
			expect(ids(dev.getThemenByKapitel('leitthema/k-a'))).toEqual([
				'themen/t-draft',
				'themen/t-ort',
			])
			expect(production.getKapitelByViertel('stadt/v-c')).toBeUndefined()
			expect(dev.getKapitelByViertel('stadt/v-c')?.id).toBe('leitthema/k-b')
		})

		it('hides a Draft from Navigation, breadcrumbs and previous/next', () => {
			expect(production.getBreadcrumbs('stadt/v-b')).toEqual([])
			expect(dev.getBreadcrumbs('stadt/v-b').map((link) => link.id)).toEqual([
				'',
				'stadt',
				'stadt/v-b',
			])
			expect(production.getNext('stadt/v-a')).toEqual({
				id: 'stadt/v-c',
				url: '/stadt/v-c',
				title: 'Viertel C',
				number: 2,
			})
			expect(dev.getNext('stadt/v-a')?.id).toBe('stadt/v-b')
			expect(production.getNext('leitthema/k-a/ab-1')?.id).toBe('leitthema/k-a/ab-3')
			expect(dev.getNext('leitthema/k-a/ab-1')?.id).toBe('leitthema/k-a/ab-2')
			expect(production.getNext('rundgaenge/r-a/s-1')?.id).toBe('rundgaenge/r-a/s-3')
		})

		it('skips a Draft Viertel as a previous/next neighbour, leaving the remaining numbers as assigned', () => {
			expect(production.getNext('stadt/v-a')).toMatchObject({ id: 'stadt/v-c', number: 2 })
			expect(production.getPrevious('stadt/v-c')).toMatchObject({ id: 'stadt/v-a', number: 1 })
			expect(dev.getNext('stadt/v-a')).toMatchObject({ id: 'stadt/v-b', number: 2 })
			expect(dev.getNext('stadt/v-b')).toMatchObject({ id: 'stadt/v-c', number: 3 })
		})

		it('hides a Draft from resolveUrl', () => {
			expect(production.resolveUrl('/stadt/v-b')).toBeUndefined()
			expect(production.resolveUrl('/stadt/v-c')?.kind).toBe('viertel')
			expect(dev.resolveUrl('/stadt/v-b')?.kind).toBe('viertel')
			expect(production.resolveUrl('/rundgaenge/r-b')).toBeUndefined()
		})

		it('keeps a Draft out of the Sitemap, in or out of dev', () => {
			const expected = [
				'',
				'rundgaenge',
				'rundgaenge/r-a',
				'rundgaenge/r-a/s-1',
				'rundgaenge/r-a/s-3',
				'stadt',
				'stadt/zentrum',
				'stadt/v-a',
				'stadt/v-c',
				'themen',
				'themen/t-ort',
				'themen/t-pub',
				'bibliothek/aufsaetze/a-pub',
				'leitthema/k-a',
				'leitthema/k-a/ab-1',
				'leitthema/k-a/ab-3',
			]
			expect(ids(flattenNavigation(production.sitemap))).toEqual(expected)
			// In dev the Viertel are numbered with their Drafts, so the published
			// ones' URLs can differ, but the same documents are listed.
			expect(ids(flattenNavigation(dev.sitemap))).toEqual(expected)
		})

		it('hides a Draft from Menus: an entry naming one fails in production only', () => {
			const error = failure('menu-draft')
			expect(error.file).toBe(path.join('menus', 'header-wissensstadt.json'))
			expect(error.reason).toContain(path.join('entwurf', 'index.mdx'))
		})

		it('fails a published Aufsatz referencing a Draft Viertel, naming both files', () => {
			const error = failure('draft-ref-aufsatz')
			expect(error.file).toBe(path.join('bibliothek', 'aufsaetze', 'publiziert', 'index.mdx'))
			expect(error.field).toBe('viertelId')
			expect(error.reason).toContain(path.join('stadt', 'entwurf', 'index.mdx'))
			expect(() =>
				buildContentGraph(path.join(fixturesDir, 'draft-ref-aufsatz'), { development: true }),
			).not.toThrow()
		})

		it('fails a published body component naming a Draft Viertel, naming both files', () => {
			const error = failure('draft-ref-body')
			expect(error.file).toBe(path.join('idee', 'index.mdx'))
			expect(error.field).toBe('ViertelTeaser.id')
			expect(error.reason).toContain(path.join('stadt', 'entwurf', 'index.mdx'))
		})

		it('fails a published Station standing at a Draft Zentrum', () => {
			const error = failure('draft-ref-station')
			expect(error.file).toBe(path.join('rundgaenge', 'r', 's', 'index.mdx'))
			expect(error.field).toBe('ortId')
			expect(error.reason).toContain(path.join('stadt', 'zentrum', 'index.mdx'))
		})

		it('fails a published Abschnitt inside a Draft Kapitel, naming both files', () => {
			const error = failure('draft-ref-parent')
			expect(error.file).toBe(path.join('leitthema', 'k', 'ab', 'index.mdx'))
			expect(error.field).toBe('(parent)')
			expect(error.reason).toContain(path.join('leitthema', 'k', 'index.mdx'))
		})

		it('fails a published Mosaik-Baustein naming a Draft Abschnitt, naming both files (issue #190)', () => {
			const error = failure('draft-ref-mosaik-baustein')
			expect(error.file).toBe(
				path.join('bibliothek', 'mosaik-bausteine', 'ein-baustein', 'index.mdx'),
			)
			expect(error.field).toBe('abschnittIds')
			expect(error.reason).toContain(
				path.join('leitthema', 'verborgenes-kapitel', 'ein-abschnitt', 'index.mdx'),
			)
		})

		it('fails a published Dossier naming a Draft Ereignis, naming both files (issue #190)', () => {
			const error = failure('draft-ref-dossier')
			expect(error.file).toBe(path.join('bibliothek', 'dossiers', 'publiziert', 'index.mdx'))
			expect(error.field).toBe('ereignisId')
			expect(error.reason).toContain(path.join('chronik', 'entwurf-ereignis', 'index.mdx'))
		})

		it('fails a published Chronik-Eintrag naming a Draft Dossier, naming both files (issue #190)', () => {
			const error = failure('draft-ref-chronik-eintrag')
			expect(error.file).toBe(path.join('chronik', 'index.mdx'))
			expect(error.field).toBe('eintraege')
			expect(error.reason).toContain(
				path.join('bibliothek', 'dossiers', 'entwurf-dossier', 'index.mdx'),
			)
		})

		it('fails a published Aufsatz naming a Draft englischeFassung, naming both files (issue #190)', () => {
			const error = failure('draft-ref-englische-fassung')
			expect(error.file).toBe(path.join('bibliothek', 'aufsaetze', 'publiziert', 'index.mdx'))
			expect(error.field).toBe('englischeFassungId')
			expect(error.reason).toContain(
				path.join('bibliothek', 'aufsaetze', 'entwurf-fassung', 'index.mdx'),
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
				{ url: '/stadt/ein-viertel', label: 'Viertelkurz' },
				{ url: '/stadt/zentrum', label: 'Zentrum' },
			])
		})
	})

	describe('Translations of every type (issue #36)', () => {
		const graph = buildContentGraph(path.join(fixturesDir, 'translation-all-types'), {
			locales: ['xx'],
		})

		it('validates and localizes an Aufsatz, with a prefixed URL under the translated area slug', () => {
			const aufsatz = graph.getAufsatz('bibliothek/aufsaetze/ein-aufsatz', 'xx')
			expect(aufsatz?.title).toBe('Translated Aufsatz')
			expect(aufsatz?.body).toContain('Translated body.')
			expect(aufsatz?.url).toBe('/xx/bibliothek/an-essay')
			expect(aufsatz?.viertelId).toBe('stadt/erste-viertel')
			expect(graph.getAufsatz('bibliothek/aufsaetze/ein-aufsatz')?.url).toBe(
				'/bibliothek/ein-aufsatz',
			)
		})

		it("uses an ancestor Seite's translated slug wherever the URL contains it", () => {
			expect(graph.getViertel('stadt/erste-viertel', 'xx')?.url).toBe('/xx/city/first-quarter')
			expect(graph.getSeite('stadt', 'xx')?.url).toBe('/xx/city')
			expect(
				graph.getLocalizedDocuments('xx').find((entry) => entry.kind === 'zentrum')?.document.url,
			).toBe('/xx/city/zentrum')
		})

		it("builds a Kapitel's, Abschnitt's and Station's URL from their translated parent", () => {
			expect(graph.getKapitel('leitthema/ein-kapitel', 'xx')?.url).toBe(
				'/xx/city/first-quarter/kapitel-1',
			)
			expect(graph.getKapitel('leitthema/ein-kapitel', 'xx')?.title).toBe('Translated Kapitel')
			expect(graph.getKapitel('leitthema/ein-kapitel', 'xx')?.untertitel).toBe(
				'Translated untertitel.',
			)
			const abschnitt = graph.getAbschnitt('leitthema/ein-kapitel/ein-abschnitt', 'xx')
			expect(abschnitt?.url).toBe('/xx/city/first-quarter/kapitel-1/1')
			expect(abschnitt?.leitsatz).toBe('Translated leitsatz.')
			expect(abschnitt?.jahr).toBe(1997)
			expect(graph.getStation('rundgaenge/ein-rundgang/eine-station', 'xx')?.url).toBe(
				'/xx/rundgaenge/ein-rundgang/a-station',
			)
		})

		it('falls back to the German document where a locale has no translation', () => {
			const fallback = graph.getAufsatz('bibliothek/aufsaetze/ohne-uebersetzung', 'xx')
			expect(fallback?.title).toBe('Ohne Übersetzung')
			expect(fallback?.url).toBe('/xx/bibliothek/ohne-uebersetzung')
		})

		it('resolves a localized URL of any type, and lists every type among the localized documents', () => {
			const resolved = graph.resolveUrl('/xx/rundgaenge/ein-rundgang/a-station')
			expect(resolved?.kind).toBe('station')
			expect(resolved?.document.id).toBe('rundgaenge/ein-rundgang/eine-station')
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
					path.join('bibliothek', 'aufsaetze', 'ein-aufsatz', 'index.xx.mdx'),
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
				expect(validationError.file).toBe(path.join('idee', 'index.xx.mdx'))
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
			expect(draftGraph.getSeite('entwurf', 'xx')).toBeUndefined()
			expect(
				draftGraph
					.getLocalizedDocuments('xx')
					.filter((entry) => entry.kind === 'seite')
					.map((entry) => entry.document.id),
			).toEqual([''])
		})
	})

	describe('Viertel order from stadt/meta.json (issue #28)', () => {
		it('is not mistaken for a Seite order by Navigation', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'stadt-valid'))

			expect(graph.viertel.map((item) => item.id)).toEqual([
				'stadt/erste-viertel',
				'stadt/zweite-viertel',
			])
			expect(graph.getSeite('stadt')).toBeDefined()
		})

		it('fails when stadt/meta.json is missing', () => {
			expect.assertions(3)

			try {
				buildContentGraph(path.join(fixturesDir, 'stadt-order-missing-file'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.file).toBe(path.join('stadt', 'meta.json'))
				expect(validationError.reason).toMatch(/not found/i)
			}
		})
	})

	describe('Bibliothek-Liste rows from bibliothek/meta.json (issue #182)', () => {
		it('orders and numbers Aufsätze and Dossiers together by bibliothek/meta.json, not natural order', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-eintraege-order'))

			expect(
				graph.bibliothekEintraege.map((entry) => [entry.nummer, entry.kind, entry.document.id]),
			).toEqual([
				[1, 'dossier', 'bibliothek/dossiers/d1'],
				[2, 'aufsatz', 'bibliothek/aufsaetze/b-aufsatz'],
				[3, 'aufsatz', 'bibliothek/aufsaetze/a-aufsatz'],
			])
		})

		it('falls back to natural order, Aufsätze before Dossiers, when there is no bibliothek/meta.json', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-eintraege-natural'))

			expect(
				graph.bibliothekEintraege.map((entry) => [entry.nummer, entry.kind, entry.document.id]),
			).toEqual([
				[1, 'aufsatz', 'bibliothek/aufsaetze/a-aufsatz'],
				[2, 'aufsatz', 'bibliothek/aufsaetze/b-aufsatz'],
				[3, 'dossier', 'bibliothek/dossiers/d1'],
			])
		})

		it('fails when bibliothek/meta.json lists an ID with no matching Bibliothek document', () => {
			expect.assertions(3)

			try {
				buildContentGraph(path.join(fixturesDir, 'bibliothek-eintraege-order-unknown-id'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.field).toBe('bibliothek/aufsaetze/does-not-exist')
				expect(validationError.reason).toMatch(/no matching Bibliothek/i)
			}
		})

		it('fails when a Bibliothek document is missing from bibliothek/meta.json', () => {
			expect.assertions(3)

			try {
				buildContentGraph(path.join(fixturesDir, 'bibliothek-eintraege-order-missing-child'))
			} catch (error) {
				expect(error).toBeInstanceOf(ContentValidationError)
				const validationError = error as ContentValidationError
				expect(validationError.field).toBe('bibliothek/aufsaetze/b-aufsatz')
				expect(validationError.reason).toMatch(/missing from the Bibliothek order/i)
			}
		})

		it('collapses the gap a Draft neighbour leaves in production, and numbers it in place in development', () => {
			const dir = path.join(fixturesDir, 'bibliothek-eintraege-draft-gap')

			const production = buildContentGraph(dir)
			expect(
				production.bibliothekEintraege.map((entry) => [entry.nummer, entry.document.id]),
			).toEqual([
				[1, 'bibliothek/aufsaetze/a-aufsatz'],
				[2, 'bibliothek/aufsaetze/c-aufsatz'],
			])

			const development = buildContentGraph(dir, { development: true })
			expect(
				development.bibliothekEintraege.map((entry) => [entry.nummer, entry.document.id]),
			).toEqual([
				[1, 'bibliothek/aufsaetze/a-aufsatz'],
				[2, 'bibliothek/aufsaetze/b-aufsatz-draft'],
				[3, 'bibliothek/aufsaetze/c-aufsatz'],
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
			expect(ids.indexOf('stadt/zentrum')).toBe(ids.indexOf('stadt') + 1)
			expect(ids.indexOf('stadt/v-c')).toBeLessThan(ids.indexOf('themen'))
			// Each Kapitel is followed by its own Abschnitte.
			expect(ids.slice(ids.indexOf('leitthema/k-a'))).toEqual([
				'leitthema/k-a',
				'leitthema/k-a/ab-1',
				'leitthema/k-a/ab-3',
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

			expect(sitemap.id).toBe('')
			expect(sitemap.children.map((item) => item.id)).toEqual([
				'rundgaenge',
				'stadt',
				'themen',
				'bibliothek/aufsaetze/a-pub',
				'leitthema/k-a',
			])
			expect(child(sitemap, 'stadt').children.map((item) => item.id)).toEqual([
				'stadt/zentrum',
				'stadt/v-a',
				'stadt/v-c',
			])
			expect(
				child(child(sitemap, 'rundgaenge'), 'rundgaenge/r-a').children.map((item) => item.id),
			).toEqual(['rundgaenge/r-a/s-1', 'rundgaenge/r-a/s-3'])
			expect(child(sitemap, 'leitthema/k-a').children.map((item) => item.id)).toEqual([
				'leitthema/k-a/ab-1',
				'leitthema/k-a/ab-3',
			])
		})
	})

	describe('Breadcrumbs, previous and next for every type (issue #23, #82)', () => {
		const graph = buildContentGraph(path.join(fixturesDir, 'leitthema-valid'))
		const rundgangGraph = buildContentGraph(path.join(fixturesDir, 'rundgang-valid'))
		const themaGraph = buildContentGraph(path.join(fixturesDir, 'thema-valid'))

		it('walks Start, Stadt-side ancestors and the Kapitel for an Abschnitt', () => {
			expect(
				graph.getBreadcrumbs('leitthema/erstes-kapitel/erster-abschnitt').map((link) => link.id),
			).toEqual([
				'',
				'stadt/erste-viertel',
				'leitthema/erstes-kapitel',
				'leitthema/erstes-kapitel/erster-abschnitt',
			])
		})

		it('walks Start, the Rundgang and the Station for a Station', () => {
			expect(
				rundgangGraph
					.getBreadcrumbs('rundgaenge/besuch-im-zentrum/station-eins')
					.map((link) => link.id),
			).toEqual(['', 'rundgaenge/besuch-im-zentrum', 'rundgaenge/besuch-im-zentrum/station-eins'])
		})

		it('links Kapitel to their neighbours in Kapitel number order', () => {
			expect(graph.getNext('leitthema/erstes-kapitel')).toEqual({
				id: 'leitthema/zweites-kapitel',
				url: '/stadt/zweite-viertel/kapitel-2',
				title: 'Zweites Kapitel',
			})
			expect(graph.getPrevious('leitthema/zweites-kapitel')?.id).toBe('leitthema/erstes-kapitel')
			expect(graph.getPrevious('leitthema/erstes-kapitel')).toBeUndefined()
			expect(graph.getNext('leitthema/zweites-kapitel')).toBeUndefined()
		})

		it('returns nothing for a type without a sequence, and for an unknown ID', () => {
			expect(graph.getNext('stadt/zentrum')).toBeUndefined()
			expect(graph.getPrevious('stadt/zentrum')).toBeUndefined()
			expect(graph.getBreadcrumbs('gibt-es-nicht')).toEqual([])
		})

		it("links Viertel to their neighbours in stadt/meta.json order, each neighbour's number set", () => {
			expect(graph.getNext('stadt/erste-viertel')).toEqual({
				id: 'stadt/zweite-viertel',
				url: '/stadt/zweite-viertel',
				title: 'Zweites Viertel',
				number: 2,
			})
			expect(graph.getPrevious('stadt/zweite-viertel')).toEqual({
				id: 'stadt/erste-viertel',
				url: '/stadt/erste-viertel',
				title: 'Erstes Viertel',
				number: 1,
			})
			expect(graph.getPrevious('stadt/erste-viertel')).toBeUndefined()
			expect(graph.getNext('stadt/zweite-viertel')).toBeUndefined()
		})

		it('links Rundgänge to their neighbours in resolved list order, carrying no number', () => {
			expect(rundgangGraph.getNext('rundgaenge/besuch-im-zentrum')).toEqual({
				id: 'rundgaenge/ohne-zentrum',
				url: '/rundgaenge/ohne-zentrum',
				title: 'Ohne Zentrum',
			})
			expect(rundgangGraph.getPrevious('rundgaenge/ohne-zentrum')?.id).toBe(
				'rundgaenge/besuch-im-zentrum',
			)
			expect(rundgangGraph.getPrevious('rundgaenge/besuch-im-zentrum')).toBeUndefined()
			expect(rundgangGraph.getNext('rundgaenge/ohne-zentrum')).toBeUndefined()
		})

		it('links Themen to their neighbours in Ortsleiste order — the Leitthema, then Themen-Orte by branch Kapitel number (issue #124) — carrying no number', () => {
			expect(themaGraph.getNext('themen/eine-welt-fuer-morgen')).toEqual({
				id: 'themen/ein-themen-ort',
				url: '/themen/ein-themen-ort',
				title: 'Ein Themen-Ort',
			})
			expect(themaGraph.getPrevious('themen/ein-themen-ort')?.id).toBe(
				'themen/eine-welt-fuer-morgen',
			)
			expect(themaGraph.getPrevious('themen/eine-welt-fuer-morgen')).toBeUndefined()
			expect(themaGraph.getNext('themen/ein-themen-ort')).toBeUndefined()
		})
	})

	describe('Person', () => {
		it('resolves a Person under /mitwirkende and keeps it out of the Bibliothek', () => {
			const graph = buildContentGraph(path.join(fixturesDir, 'bibliothek-valid'))

			const person = graph.getPerson('mitwirkende/eine-person')
			expect(person).toMatchObject({
				url: '/mitwirkende/eine-person',
				gruppe: 'partner',
				aufgabe: 'Platzhalter-Aufgabe',
			})
			expect(graph.resolveUrl('/mitwirkende/eine-person')?.kind).toBe('person')
			expect(graph.bibliothekEintraege.map((entry) => entry.document.id)).not.toContain(
				'mitwirkende/eine-person',
			)
		})

		it('fails a Person without gruppe, naming the file and the field', () => {
			expect(() => buildContentGraph(path.join(fixturesDir, 'person-without-gruppe'))).toThrow(
				/gruppe/,
			)
		})
	})
})
