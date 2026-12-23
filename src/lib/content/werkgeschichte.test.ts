import { describe, expect, it } from 'vitest'

import type { Loaded } from './loader'
import { ATELIER_ID, WERKGESCHICHTE_ID } from './locations'
import { seiteFrontmatterSchema } from './schemas'
import type { Werk } from './types'
import { resolveFassungen } from './werkgeschichte'

const FRUEH = `${ATELIER_ID}/frueh`
const SPAET = `${ATELIER_ID}/spaet`
const ENTWURF = `${ATELIER_ID}/entwurf`

const werke = [FRUEH, SPAET, ENTWURF].map((id): Loaded<'werk'> & Werk => ({
	id,
	file: `${id}/index.mdx`,
	url: `/${id}`,
	title: id,
	description: 'Test',
	draft: id === ENTWURF,
	body: '',
	zaehlung: 'arabisch',
	untertitel: 'Test',
	autor: 'Test',
	jahre: '1990',
	entstehung: 'Test',
	stand: 'Test',
	gapCount: 0,
}))

function fassung(werkId: string, datum: string | number, rest: object = {}) {
	return { werkId, datum, titel: `Fassung ${datum}`, text: 'Test', ...rest }
}

function parse(fassungen: readonly object[], draft = false) {
	return seiteFrontmatterSchema.safeParse({ title: 'T', description: 'D', draft, fassungen })
}

function resolve(fassungen: readonly object[], { id = WERKGESCHICHTE_ID, draft = false } = {}) {
	const seite = { id, file: `${id}/index.mdx`, body: '', ...parse(fassungen, draft).data! }
	return resolveFassungen(
		[seite],
		werke,
		werke.filter((werk) => !werk.draft),
		(document) => !document.draft,
	)
}

describe('resolveFassungen', () => {
	it('puts the Fassungen of all Werke in one order by date, each with its year', () => {
		const fassungen = resolve([
			fassung(SPAET, '2020-10-30', { aktuell: true }),
			fassung(FRUEH, 1993, { aktuell: true }),
			fassung(SPAET, '2020-03-17'),
			fassung(SPAET, '2020-03'),
		])

		expect(fassungen.map(({ jahr, datum, werk }) => [jahr, datum, werk.id])).toEqual([
			[1993, '1993', FRUEH],
			[2020, '2020-03', SPAET],
			[2020, '2020-03-17', SPAET],
			[2020, '2020-10-30', SPAET],
		])
	})

	it('anchors each Werk once, at its first Fassung', () => {
		const fassungen = resolve([
			fassung(SPAET, 2001, { aktuell: true }),
			fassung(FRUEH, 1999, { aktuell: true }),
			fassung(SPAET, 1998),
		])

		expect(fassungen.map(({ anchor }) => anchor)).toEqual(['spaet', 'frueh', undefined])
	})

	it('is empty without a published Werkgeschichte', () => {
		expect(resolveFassungen([], werke, werke, () => true)).toEqual([])
		expect(resolve([fassung(ENTWURF, 1993, { aktuell: true })], { draft: true })).toEqual([])
	})

	it.each([
		['an unknown Werk', [fassung('fehlt', 1993, { aktuell: true })], /unknown ID/],
		['a Draft Werk', [fassung(ENTWURF, 1993, { aktuell: true })], /Draft/],
		['no current Fassung', [fassung(FRUEH, 1993)], /exactly one/],
		[
			'two current ones',
			[fassung(FRUEH, 1993, { aktuell: true }), fassung(FRUEH, 1994, { aktuell: true })],
			/exactly one/,
		],
	])('fails for %s', (_case, fassungen, reason) => {
		expect(() => resolve(fassungen)).toThrow(reason)
	})

	it('fails on any other Seite', () => {
		expect(() => resolve([], { id: 'impressum' })).toThrow(/only the Werkgeschichte/)
	})
})

describe('the frontmatter of a Fassung', () => {
	it.each([1993, '1993', '2022-08', '2015-09-05'])('takes the date %s', (datum) => {
		expect(parse([fassung(FRUEH, datum)]).success).toBe(true)
	})

	it.each(['2015-13', '2015-02-30', '5. September 2015', 'um 1993', '15-09'])(
		'refuses the date %s',
		(datum) => {
			expect(parse([fassung(FRUEH, datum)]).success).toBe(false)
		},
	)

	it('refuses an outline on the current Fassung', () => {
		const gliederung = [{ titel: 'Anfang' }]

		expect(parse([fassung(FRUEH, 1993, { gliederung })]).success).toBe(true)
		expect(parse([fassung(FRUEH, 1993, { gliederung, aktuell: true })]).success).toBe(false)
	})
})
