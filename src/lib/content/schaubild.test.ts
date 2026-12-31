import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterAll, describe, expect, it } from 'vitest'

import { ContentValidationError } from './errors'
import { buildContentGraph } from './graph'
import { flattenNavigation } from './sitemap'

const VALID = fileURLToPath(new URL('./__fixtures__/schaubild-valid', import.meta.url))
const WERK = 'atelier-fuer-innovationen/ein-werk'
const TEIL = `${WERK}/ein-teil`
const PLAN = `${TEIL}/schaubilder/der-plan-2`
const ENTWURF = `${TEIL}/schaubilder/abbildung-4-der-entwurf`

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'schaubild-'))

afterAll(() => fs.rmSync(root, { recursive: true, force: true }))

// The valid fixture with some of its files replaced, or removed by `undefined`.
function changed(files: Record<string, string | undefined>): string {
	const directory = fs.mkdtempSync(path.join(root, 'content-'))
	fs.cpSync(VALID, directory, { recursive: true })
	for (const [file, text] of Object.entries(files)) {
		const target = path.join(directory, file)
		if (text === undefined) {
			fs.rmSync(target)
			continue
		}
		fs.mkdirSync(path.dirname(target), { recursive: true })
		fs.writeFileSync(target, text)
	}
	return directory
}

function scene(nodes: unknown[] = [], fields: object = {}): string {
	return JSON.stringify({ width: 100, height: 50, background: '#ffffff', nodes, ...fields })
}

// The hash of the fixture's "innen", and one for a slide a test adds.
const HASH_INNEN = 'aaaaaaaaaa'
const HASH_NEU = 'bbbbbbbbbb'

function frame(id: string, hash: string) {
	return { ...FRAME, id, hash }
}

const FRAME = { kind: 'frame', x: 0, y: 0, width: 8, height: 4, slideWidth: 80, slideHeight: 40 }
const BOX = { id: 'a', kind: 'shape', x: 0, y: 0, width: 10, height: 10, shape: 'rect' }

describe('Schaubild (issue #359)', () => {
	const graph = buildContentGraph(VALID)

	it('takes its title, its description and its place from its Abbildung', () => {
		expect(graph.getSchaubild(PLAN)).toMatchObject({
			url: `/${WERK}/schaubilder/der-plan-2`,
			title: 'Der Plan',
			description: 'Zwei Felder und ein Pfeil dazwischen',
			draft: false,
			werkId: WERK,
			teilId: TEIL,
			abbildung: {
				anchor: 'der-plan-2',
				position: 2,
				bildUrl: `/content/${TEIL}/bild.svg`,
			},
			stelle: { title: 'Der Plan', url: `/${TEIL}#der-plan` },
		})
		expect(graph.getSchaubild(PLAN)?.scene.nodes.map(({ id }) => id)).toEqual(['rahmen', 'bild'])
	})

	it('leads to the Teil itself from an Abbildung before the first heading', () => {
		const schaubild = graph.getSchaubild(`${TEIL}/schaubilder/abbildung-1-vor-dem-anfang`)

		expect(schaubild?.stelle).toEqual({ title: undefined, url: `/${TEIL}` })
	})

	it('loads one named only in a group without Abbildung, Teil and place', () => {
		const schaubild = graph.getSchaubild(`${TEIL}/schaubilder/innen`)

		expect(schaubild).toMatchObject({
			title: 'Das innere Schaubild',
			description: 'Ein Kreis im Plan',
			gruppeId: PLAN,
			werkId: WERK,
		})
		expect(schaubild?.abbildung).toBeUndefined()
		expect(schaubild?.teilId).toBeUndefined()
		expect(schaubild?.stelle).toBeUndefined()
		expect(graph.getBreadcrumbs(`${TEIL}/schaubilder/innen`).map(({ id }) => id)).toEqual([
			'atelier-fuer-innovationen',
			WERK,
			TEIL,
			PLAN,
			`${TEIL}/schaubilder/innen`,
		])
		expect(flattenNavigation(graph.sitemap).map(({ url }) => url)).toContain(schaubild?.url)
	})

	it('is found by its address, in the Sitemap and in breadcrumbs', () => {
		const url = `/${WERK}/schaubilder/der-plan-2`

		expect(graph.resolveUrl(url)).toMatchObject({ kind: 'schaubild', document: { id: PLAN } })
		expect(flattenNavigation(graph.sitemap).map((link) => link.url)).toContain(url)
		expect(graph.getBreadcrumbs(PLAN).map(({ id }) => id)).toEqual([
			'atelier-fuer-innovationen',
			WERK,
			TEIL,
			PLAN,
		])
		expect(graph.getSchaubilderByTeil(TEIL)).toHaveLength(2)
	})

	it('publishes the pictures of its scene', () => {
		expect(graph.bodyImages).toContain(`${PLAN}/bild.svg`)
	})

	it('stays out of a release graph as a Draft, and shows in development', () => {
		const url = `/${WERK}/schaubilder/abbildung-4-der-entwurf`
		const development = buildContentGraph(VALID, { development: true })

		expect(graph.getSchaubild(ENTWURF)).toBeUndefined()
		expect(graph.resolveUrl(url)).toBeUndefined()
		expect(graph.schaubilder.map(({ id }) => id)).not.toContain(ENTWURF)
		expect(graph.bodyImages).not.toContain(`${ENTWURF}/entwurf.svg`)
		expect(development.getSchaubild(ENTWURF)?.draft).toBe(true)
		expect(development.bodyImages).toContain(`${ENTWURF}/entwurf.svg`)
		expect(flattenNavigation(development.sitemap).map((link) => link.url)).not.toContain(url)
	})

	it('has an overview per Werk, once in the Sitemap', () => {
		const url = `/${WERK}/schaubilder`

		expect(graph.getSchaubildUebersichtByWerk(WERK)).toMatchObject({
			url,
			title: 'Schaubilder zu „Ein Werk“',
			shortTitle: 'Schaubilder',
			draft: false,
		})
		expect(graph.resolveUrl(url)).toMatchObject({
			kind: 'schaubildUebersicht',
			document: { werkId: WERK },
		})
		expect(graph.getBreadcrumbs(`${WERK}/schaubilder`).map(({ title }) => title)).toEqual([
			'Atelier',
			'Ein Werk',
			'Schaubilder',
		])
		expect(flattenNavigation(graph.sitemap).filter((link) => link.url === url)).toHaveLength(1)
	})

	it('lists the Schaubilder of a Werk in the order of its text, without its Drafts', () => {
		const development = buildContentGraph(VALID, { development: true })

		expect(graph.getSchaubilderByWerk(WERK).map(({ title }) => title)).toEqual([
			'Abbildung 1 Vor dem Anfang',
			'Der Plan',
			'Das innere Schaubild',
		])
		expect(development.getSchaubilderByWerk(WERK)).toHaveLength(4)
	})

	it('follows the order of the Teile, not of their folders', () => {
		const second = `${WERK}/zweiter-teil`
		const directory = changed({
			[`${WERK}/meta.json`]: JSON.stringify([second, TEIL]),
			[`${second}/index.mdx`]:
				'---\ntitle: Z\ndescription: D\nrolle: teil\nzustand: vollstaendig\n---\n\n<Abbildung unterschrift="Zuerst">\n![Ein Plan](./bild.svg)\n</Abbildung>\n',
			[`${second}/bild.svg`]: '<svg />',
			[`${second}/schaubilder/zuerst/scene.json`]: scene(),
		})

		const [first] = buildContentGraph(directory).getSchaubilderByWerk(WERK)
		expect(first.title).toBe('Zuerst')
	})

	it('lists those that lie in another one in the order of its group', () => {
		const entries = ['zuerst', 'innen'].map((slug) => ({ slug, title: slug, description: 'D' }))
		const directory = changed({
			[`${PLAN}/scene.json`]: scene([frame('a', HASH_INNEN), frame('b', HASH_NEU)]),
			[`${PLAN}/group.json`]: JSON.stringify(entries),
			[`${TEIL}/schaubilder/zuerst/scene.json`]: scene([], { hash: HASH_NEU }),
		})

		const titles = buildContentGraph(directory)
			.getSchaubilderByWerk(WERK)
			.map(({ title }) => title)
		expect(titles).toEqual(['Abbildung 1 Vor dem Anfang', 'Der Plan', 'zuerst', 'innen'])
	})

	it('has no overview in a release graph while every Schaubild is a Draft', () => {
		const url = `/${WERK}/schaubilder`
		const drafts = {
			[`${TEIL}/schaubilder/abbildung-1-vor-dem-anfang/scene.json`]: scene([], { draft: true }),
			[`${PLAN}/scene.json`]: scene([frame('a', HASH_INNEN)], { draft: true }),
			[`${TEIL}/schaubilder/innen/scene.json`]: scene([], { draft: true, hash: HASH_INNEN }),
		}
		const directory = changed(drafts)
		const release = buildContentGraph(directory)
		const development = buildContentGraph(directory, { development: true })

		expect(release.getSchaubildUebersichtByWerk(WERK)).toBeUndefined()
		expect(release.getSchaubilderByWerk(WERK)).toEqual([])
		expect(release.resolveUrl(url)).toBeUndefined()
		expect(flattenNavigation(release.sitemap).map((link) => link.url)).not.toContain(url)
		expect(development.getSchaubildUebersichtByWerk(WERK)?.draft).toBe(true)
		expect(flattenNavigation(development.sitemap).map((link) => link.url)).not.toContain(url)

		const einstieg = {
			'atelier-fuer-innovationen/index.mdx': `---\ntitle: A\ndescription: D\n---\n\n[Alle](${url})\n`,
		}
		expect(() => buildContentGraph(changed(einstieg))).not.toThrow()
		expect(() => buildContentGraph(changed({ ...drafts, ...einstieg }))).toThrow(
			/references a Draft/,
		)
	})

	it("continues the Werk's translated address", () => {
		const directory = changed({ [`${WERK}/index.xx.mdx`]: '---\nslug: a-work\n---\n\nText.\n' })
		const translated = buildContentGraph(directory, { locales: ['xx'] })

		expect(translated.getSchaubild(PLAN, 'xx')).toMatchObject({
			url: '/xx/atelier-fuer-innovationen/a-work/schaubilder/der-plan-2',
			stelle: { url: '/xx/atelier-fuer-innovationen/a-work/ein-teil#der-plan' },
		})
		expect(translated.getSchaubildUebersichtByWerk(WERK, 'xx')?.url).toBe(
			'/xx/atelier-fuer-innovationen/a-work/schaubilder',
		)
	})

	it('leads to the translated section of a translated Teil', () => {
		const german = fs.readFileSync(path.join(VALID, TEIL, 'index.mdx'), 'utf8')
		const body = german.split('---\n')[2].replace('### Der Plan', '### A plan')
		const directory = changed({ [`${TEIL}/index.xx.mdx`]: `---\ntitle: A part\n---\n${body}` })
		const translated = buildContentGraph(directory, { locales: ['xx'] })

		expect(translated.getSchaubild(PLAN, 'xx')?.stelle).toMatchObject({
			title: 'A plan',
			url: expect.stringMatching(/ein-teil#a-plan/),
		})
	})

	it.each(['der-plan-2', 'innen'])(
		'leads from a Blickpunkt of "%s" to its sentence, and to the section of a translated Teil',
		(slug) => {
			const german = fs.readFileSync(path.join(VALID, TEIL, 'index.mdx'), 'utf8')
			const files = {
				[`${TEIL}/index.mdx`]: `${german}\nAm Ende steht ein Satz.\n`,
				[`${TEIL}/schaubilder/${slug}/lesegang.json`]: JSON.stringify({
					introduction: 'So.',
					blickpunkte: [{ title: 'Eins', lesehilfe: 'Hier.', opening: 'Am Ende' }],
				}),
			}
			function urlIn(more: Record<string, string>, locale?: string) {
				const graph = buildContentGraph(changed({ ...files, ...more }), { locales: ['xx'] })
				return graph.getSchaubild(`${TEIL}/schaubilder/${slug}`, locale)?.lesegang?.blickpunkte[0]
					.stelle.url
			}
			const translation = german.split('---\n')[2].replace('## Das Ende', '## The end')

			expect(urlIn({})).toBe(`/${TEIL}#das-ende:~:text=Am%20Ende`)
			expect(urlIn({}, 'xx')).toBe(`/xx/${TEIL}#das-ende:~:text=Am%20Ende`)
			expect(
				urlIn({ [`${TEIL}/index.xx.mdx`]: `---\ntitle: A part\n---\n${translation}` }, 'xx'),
			).toBe(`/xx/${TEIL}#the-end`)
		},
	)

	it('can be linked to by its address from a text', () => {
		function einstieg(slug: string) {
			const link = `[Plan](/${WERK}/schaubilder/${slug})`
			return {
				'atelier-fuer-innovationen/index.mdx': `---\ntitle: A\ndescription: D\n---\n\n${link}\n`,
			}
		}

		expect(() => buildContentGraph(changed(einstieg('der-plan-2')))).not.toThrow()
		expect(() => buildContentGraph(changed(einstieg('fehlt')))).toThrow(/unknown address/)
		expect(() => buildContentGraph(changed(einstieg('abbildung-4-der-entwurf')))).toThrow(
			/references a Draft: .*abbildung-4-der-entwurf\/scene\.json/,
		)
	})

	describe('groups (issue #366)', () => {
		// "Abbildung 4" and "innen" lie in the Plan; "Abbildung 1" holds "Abbildung 4" too.
		const ANFANG = `${TEIL}/schaubilder/abbildung-1-vor-dem-anfang`
		const INNEN = `${TEIL}/schaubilder/innen`
		const files = {
			[`${ANFANG}/scene.json`]: scene([frame('x', HASH_NEU)]),
			[`${ENTWURF}/scene.json`]: scene([], { hash: HASH_NEU }),
			[`${PLAN}/scene.json`]: scene([frame('a', HASH_INNEN), frame('b', HASH_NEU)]),
			[`${PLAN}/group.json`]: JSON.stringify([
				{ slug: 'abbildung-4-der-entwurf' },
				{ slug: 'innen', title: 'Innen', description: 'D' },
			]),
		}
		function gruppe(of: string, content = files) {
			return buildContentGraph(changed(content))
				.getSchaubildGruppe(of)
				.map(({ nummer, lage, schaubild }) => [nummer, lage, schaubild.id])
		}

		it('lists the Schaubilder of a group with number and relation', () => {
			expect(gruppe(PLAN)).toEqual([
				[1, 'aktuell', PLAN],
				[2, 'liegtDarin', ENTWURF],
				[3, 'liegtDarin', INNEN],
			])
			expect(gruppe(INNEN)).toEqual([
				[1, 'enthaelt', PLAN],
				[2, 'daneben', ENTWURF],
				[3, 'aktuell', INNEN],
			])
		})

		it('takes the same embedded slide in two decks for one Schaubild', () => {
			const twoDecks = buildContentGraph(changed(files))

			expect(twoDecks.schaubilder.filter(({ scene: { hash } }) => hash === HASH_NEU)).toHaveLength(
				1,
			)
			expect(twoDecks.getSchaubild(ANFANG)?.enthaelt).toEqual([ENTWURF])
			expect(twoDecks.getSchaubild(PLAN)?.enthaelt).toEqual([ENTWURF, INNEN])
			expect(gruppe(ENTWURF)).toEqual([
				[1, 'enthaelt', ANFANG],
				[2, 'aktuell', ENTWURF],
				[3, 'enthaelt', PLAN],
				[4, 'daneben', INNEN],
			])
		})

		it('is empty for a Schaubild that neither contains one nor lies in one', () => {
			expect(graph.getSchaubildGruppe(ANFANG)).toEqual([])
		})

		it('leaves a Draft out of a release graph', () => {
			const draft = scene([], { hash: HASH_NEU, draft: true })
			expect(gruppe(PLAN, { ...files, [`${ENTWURF}/scene.json`]: draft })).toEqual([
				[1, 'aktuell', PLAN],
				[2, 'liegtDarin', INNEN],
			])
		})

		it('names one of another Teil, and has localized addresses', () => {
			const second = `${WERK}/zweiter-teil`
			const directory = changed({
				...files,
				[`${WERK}/index.xx.mdx`]: '---\nslug: a-work\n---\n\nText.\n',
				[`${WERK}/meta.json`]: JSON.stringify([TEIL, second]),
				[`${second}/index.mdx`]:
					'---\ntitle: Z\ndescription: D\nrolle: teil\nzustand: vollstaendig\n---\n\n<Abbildung unterschrift="Dort">\n![Ein Plan](./bild.svg)\n</Abbildung>\n',
				[`${second}/bild.svg`]: '<svg />',
				[`${second}/schaubilder/dort/scene.json`]: scene([], { hash: 'cccccccccc' }),
				[`${PLAN}/scene.json`]: scene([frame('a', HASH_INNEN), frame('b', 'cccccccccc')]),
				[`${PLAN}/group.json`]: JSON.stringify([
					{ slug: 'dort' },
					{ slug: 'innen', title: 'Innen', description: 'D' },
				]),
			})
			const translated = buildContentGraph(directory, { locales: ['xx'] })

			expect(
				translated.getSchaubildGruppe(PLAN, 'xx').map(({ schaubild: { url } }) => url),
			).toEqual(
				['der-plan-2', 'dort', 'innen'].map(
					(slug) => `/xx/atelier-fuer-innovationen/a-work/schaubilder/${slug}`,
				),
			)
		})
	})

	describe('Verweise (issue #367)', () => {
		const ANFANG = `${TEIL}/schaubilder/abbildung-1-vor-dem-anfang`
		function label(id: string, text: string) {
			const paragraphs = [{ align: 'left', runs: [{ text }] }]
			return { ...BOX, id, text: { anchor: 'top', paragraphs } }
		}
		const files = {
			[`${ANFANG}/scene.json`]: scene([label('x', 'Das Haus'), label('y', 'Der Garten')]),
			[`${ENTWURF}/scene.json`]: scene([label('z', 'Das Haus')], { draft: true }),
			[`${PLAN}/scene.json`]: scene([frame('f', HASH_INNEN), label('a', 'Das Haus!')]),
			[`${WERK}/index.xx.mdx`]: '---\nslug: a-work\n---\n\nText.\n',
		}
		const directory = changed(files)

		it('lists the related Schaubilder with the labels as this one has them', () => {
			expect(
				buildContentGraph(directory)
					.getVerwandteSchaubilder(PLAN)
					.map(({ schaubild, verweise }) => [schaubild.id, verweise]),
			).toEqual([[ANFANG, [{ key: 'dashaus', text: 'Das Haus!', nodeIds: ['a'] }]]])
		})

		it('shows a Draft in development only, and has localized addresses', () => {
			const development = buildContentGraph(directory, { development: true, locales: ['xx'] })
			expect(
				development.getVerwandteSchaubilder(PLAN, 'xx').map(({ schaubild: { url } }) => url),
			).toEqual(
				['abbildung-1-vor-dem-anfang', 'abbildung-4-der-entwurf'].map(
					(slug) => `/xx/atelier-fuer-innovationen/a-work/schaubilder/${slug}`,
				),
			)
		})
	})

	const planScene = `${PLAN}/scene.json`
	const planGroup = `${PLAN}/group.json`
	const entry = { slug: 'innen', title: 'T', description: 'D' }
	it.each<[string, Record<string, string | undefined>, string, string, RegExp]>([
		['no JSON', { [planScene]: '{' }, planScene, '(scene)', /invalid JSON/],
		['no nodes', { [planScene]: '{"width":1,"height":1}' }, planScene, 'background', /./],
		[
			'an unknown kind of node',
			{ [planScene]: scene([{ ...BOX, kind: 'table' }]) },
			planScene,
			'nodes.0.kind',
			/./,
		],
		[
			'a colour that is none',
			{ [planScene]: scene([{ ...BOX, fill: 'red' }]) },
			planScene,
			'nodes.0.fill',
			/#rrggbb/,
		],
		[
			'a field the contract does not know',
			{ [planScene]: scene([{ ...BOX, glow: 1 }]) },
			planScene,
			'nodes.0',
			/glow/,
		],
		[
			'a custom form without a path',
			{ [planScene]: scene([{ ...BOX, shape: 'custom' }]) },
			planScene,
			'nodes.0.path',
			/needs a path/,
		],
		[
			'a path on another form',
			{ [planScene]: scene([{ ...BOX, path: 'M0,0H10' }]) },
			planScene,
			'nodes.0.path',
			/no other shape/,
		],
		[
			'a path that is no SVG path',
			{ [planScene]: scene([{ ...BOX, shape: 'custom', path: 'rund' }]) },
			planScene,
			'nodes.0.path',
			/SVG path/,
		],
		['an ID used twice', { [planScene]: scene([BOX, BOX]) }, planScene, 'nodes.1.id', /twice/],
		[
			'a parent that is no frame before it',
			{ [planScene]: scene([BOX, { ...BOX, id: 'b', parent: 'a' }]) },
			planScene,
			'nodes.1.parent',
			/frame/,
		],
		[
			'a missing picture',
			{ [`${PLAN}/bild.svg`]: undefined },
			planScene,
			'nodes.1.src',
			/not found: bild\.svg/,
		],
		[
			'neither an Abbildung nor a group',
			{ [`${TEIL}/schaubilder/verwaist/scene.json`]: scene() },
			`${TEIL}/schaubilder/verwaist/scene.json`,
			'(abbildung)',
			/no Abbildung.*group\.json/,
		],
		[
			'a place outside a Teil',
			{ [`${WERK}/schaubilder/der-plan/scene.json`]: scene() },
			`${WERK}/schaubilder/der-plan/scene.json`,
			'(parent)',
			/Teil/,
		],
		[
			'a group entry without a scene',
			{ [planGroup]: JSON.stringify([entry, { ...entry, slug: 'fehlt' }]) },
			planGroup,
			'fehlt',
			/no scene/,
		],
		[
			'a group entry for a scene with an Abbildung',
			{ [planGroup]: JSON.stringify([entry, { ...entry, slug: 'abbildung-4-der-entwurf' }]) },
			planGroup,
			'abbildung-4-der-entwurf',
			/Abbildung/,
		],
		[
			'a scene listed twice',
			{ [planGroup]: JSON.stringify([entry, entry]) },
			planGroup,
			'innen',
			/already/,
		],
		[
			'a scene named twice',
			{ [planGroup]: JSON.stringify([entry, { slug: 'innen' }]) },
			planGroup,
			'innen',
			/already/,
		],
		[
			'a group entry with a title and no description',
			{ [planGroup]: JSON.stringify([{ slug: 'innen', title: 'T' }]) },
			planGroup,
			'0',
			/neither/,
		],
		[
			'a named Schaubild that no scene has',
			{ [planGroup]: JSON.stringify([entry, { slug: 'fehlt' }]) },
			planGroup,
			'fehlt',
			/no scene/,
		],
		[
			'a group entry that lies in no frame',
			{ [planGroup]: JSON.stringify([entry, { slug: 'abbildung-4-der-entwurf' }]) },
			planGroup,
			'abbildung-4-der-entwurf',
			/no frame/,
		],
		[
			'two scenes of the same slide',
			{ [planScene]: scene([frame('a', HASH_INNEN)], { hash: HASH_INNEN }) },
			`${TEIL}/schaubilder/innen/scene.json`,
			'(schaubild-hash)',
			/der-plan-2/,
		],
		[
			'a group without a scene of its own',
			{ [`${TEIL}/schaubilder/leer/group.json`]: '[]' },
			`${TEIL}/schaubilder/leer/group.json`,
			'(group)',
			/scene\.json/,
		],
		[
			'a Lesegang without a scene',
			{ [`${TEIL}/schaubilder/leer/lesegang.json`]: '{}' },
			`${TEIL}/schaubilder/leer/lesegang.json`,
			'(lesegang)',
			/scene\.json/,
		],
		[
			'a Lesegang of a Draft that opens with words the Teil does not have',
			{
				[`${ENTWURF}/lesegang.json`]: JSON.stringify({
					introduction: 'So.',
					blickpunkte: [{ title: 'Eins', lesehilfe: 'Hier.', opening: 'Kein solcher Satz' }],
				}),
			},
			`${ENTWURF}/lesegang.json`,
			'blickpunkte.0.opening',
			/open no sentence/,
		],
		[
			'a published one in a Draft group',
			{ [planScene]: scene([frame('a', HASH_INNEN)], { draft: true }) },
			`${TEIL}/schaubilder/innen/scene.json`,
			'(parent)',
			/Draft/,
		],
		[
			'a Teil at the address of the overview',
			{
				[`${WERK}/schaubilder/index.mdx`]:
					'---\ntitle: Z\ndescription: D\nrolle: teil\nzustand: vollstaendig\n---\n\nText.\n',
				[`${WERK}/meta.json`]: JSON.stringify([TEIL, `${WERK}/schaubilder`]),
			},
			`${WERK}/schaubilder/index.mdx`,
			'(teil-slug)',
			/another slug/,
		],
		[
			'an address used twice in a Werk',
			{
				[`${WERK}/meta.json`]: JSON.stringify([TEIL, `${WERK}/zweiter-teil`]),
				[`${WERK}/zweiter-teil/index.mdx`]:
					'---\ntitle: Z\ndescription: D\nrolle: teil\nzustand: vollstaendig\n---\n\n<Abbildung unterschrift="Der Plan 2">\n![Ein Plan](./bild.svg)\n</Abbildung>\n',
				[`${WERK}/zweiter-teil/bild.svg`]: '<svg />',
				[`${WERK}/zweiter-teil/schaubilder/der-plan-2/scene.json`]: scene(),
			},
			`${WERK}/zweiter-teil/schaubilder/der-plan-2/scene.json`,
			'(schaubild-slug)',
			/der-plan-2/,
		],
	])('fails for %s, naming file and field', (_case, files, file, field, reason) => {
		expect.assertions(4)

		try {
			buildContentGraph(changed(files))
		} catch (error) {
			expect(error).toBeInstanceOf(ContentValidationError)
			const validationError = error as ContentValidationError
			expect(validationError.file).toBe(file)
			expect(validationError.field).toBe(field)
			expect(validationError.reason).toMatch(reason)
		}
	})
})
