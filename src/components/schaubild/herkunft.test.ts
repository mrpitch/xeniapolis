import { describe, expect, it } from 'vitest'

import { originIn, returnAddress, withHerkunft } from './herkunft'

const PLAN = '/werk/schaubilder/plan'
const HAMMER = '/werk/schaubilder/hammer'
const STIFT = '/werk/schaubilder/stift'

describe('withHerkunft', () => {
	it('names the Schaubild and the Blickpunkt the reader leaves', () => {
		expect(withHerkunft(HAMMER, `${PLAN}#blickpunkt-3`)).toBe(`${HAMMER}?von=plan&von-blickpunkt=3`)
	})

	it('names the Blickpunkt beside a chosen label too', () => {
		expect(withHerkunft(HAMMER, `${PLAN}#blickpunkt-3&beschriftung-haus`)).toBe(
			`${HAMMER}?von=plan&von-blickpunkt=3`,
		)
		expect(withHerkunft(HAMMER, `${PLAN}#beschriftung-haus`)).toBe(HAMMER)
	})

	it('keeps the fragment of the link', () => {
		expect(withHerkunft(`${HAMMER}#verweis-haus`, `${PLAN}#blickpunkt-3`)).toBe(
			`${HAMMER}?von=plan&von-blickpunkt=3#verweis-haus`,
		)
	})

	it('adds nothing where no Blickpunkt is left', () => {
		expect(withHerkunft(HAMMER, PLAN)).toBe(HAMMER)
		expect(withHerkunft(HAMMER, `${PLAN}#verweis-haus`)).toBe(HAMMER)
		expect(withHerkunft(HAMMER, '')).toBe(HAMMER)
	})

	it('hands the origin on from a Schaubild without a Blickpunkt in view', () => {
		expect(withHerkunft(STIFT, `${HAMMER}?von=plan&von-blickpunkt=3`)).toBe(
			`${STIFT}?von=plan&von-blickpunkt=3`,
		)
		expect(withHerkunft(STIFT, `${HAMMER}?von=plan&von-blickpunkt=3#blickpunkt-1`)).toBe(
			`${STIFT}?von=hammer&von-blickpunkt=1`,
		)
	})

	it('never names a Schaubild as its own origin', () => {
		expect(withHerkunft(PLAN, `${HAMMER}?von=plan&von-blickpunkt=3`)).toBe(PLAN)
	})

	it('leaves a link out of the Schaubilder of this Werk alone', () => {
		for (const url of ['/anderes-werk/schaubilder/hammer', '/werk/teil#abschnitt']) {
			expect(withHerkunft(url, `${PLAN}#blickpunkt-3`)).toBe(url)
		}
	})
})

describe('returnAddress', () => {
	it('leads back to the Blickpunkt left on the Schaubild of origin', () => {
		expect(returnAddress(PLAN, `${HAMMER}?von=plan&von-blickpunkt=3`)).toBe(`${PLAN}#blickpunkt-3`)
		expect(returnAddress(PLAN, `${HAMMER}?von=plan&von-blickpunkt=3#blickpunkt-1`)).toBe(
			`${PLAN}?von=hammer&von-blickpunkt=1#blickpunkt-3`,
		)
	})

	it('leads to the start of any other', () => {
		expect(returnAddress(STIFT, `${HAMMER}?von=plan&von-blickpunkt=3`)).toBe(
			`${STIFT}?von=plan&von-blickpunkt=3`,
		)
	})

	it('stays where the reader is on the Schaubild in view', () => {
		const here = `${HAMMER}?von=plan&von-blickpunkt=3#blickpunkt-1`
		expect(returnAddress(HAMMER, here)).toBe(here)
	})

	it('ignores an origin that is not one', () => {
		for (const query of ['?von=plan', '?von-blickpunkt=3', '?von=plan&von-blickpunkt=x']) {
			expect(returnAddress(PLAN, `${HAMMER}${query}`)).toBe(PLAN)
		}
	})
})

describe('originIn', () => {
	const ziele = [{ url: PLAN, title: 'Der Plan', count: 3 }]

	it('finds the Schaubild and the Blickpunkt the reader came from', () => {
		expect(originIn(ziele, `${HAMMER}?von=plan&von-blickpunkt=3#verweis-haus`)).toEqual({
			...ziele[0],
			nummer: 3,
		})
	})

	it('finds none for a reader who came another way or a Blickpunkt that is not there', () => {
		for (const query of ['', '?von=stift&von-blickpunkt=1', '?von=plan&von-blickpunkt=4']) {
			expect(originIn(ziele, `${HAMMER}${query}`)).toBeUndefined()
		}
		expect(originIn(ziele, '')).toBeUndefined()
	})
})
