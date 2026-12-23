import { describe, expect, it } from 'vitest'

import { validateAtelierLinks } from './atelier-links'

const WERK = 'atelier-fuer-innovationen/ein-werk'
const outline = [{ id: 'anfang', title: 'Anfang', level: 2, hasGap: false }] as const
const targets = new Map(
	[
		{ id: WERK, draft: false, outline: [] },
		{ id: `${WERK}/eins`, draft: false, outline },
		{ id: `${WERK}/zwei`, draft: false, outline },
		{ id: `${WERK}/entwurf`, draft: true, outline },
	].map((target) => [target.id, target]),
)

function check(body: string, id = `${WERK}/eins`) {
	validateAtelierLinks(
		{ id, file: `${id}/index.mdx`, draft: false, body, outline: targets.get(id)?.outline ?? [] },
		targets,
		({ draft }) => !draft,
	)
}

describe('validateAtelierLinks', () => {
	it.each([
		'[x](#anfang)',
		`[x](/${WERK}/zwei#anfang)`,
		'[x](zwei)',
		'[x](https://example.com/#y)',
	])('passes %s', (body) => {
		expect(() => check(body)).not.toThrow()
	})

	it.each([
		['[x](#ende)', /unknown anchor/],
		[`[x](/${WERK}#anfang)`, /unknown anchor/],
		['[x](fehlt)', /unknown address/],
		[`[x][y]\n\n[y]: /${WERK}/fehlt`, /unknown address/],
		[`<a href={'/${WERK}/fehlt'}>x</a>`, /unknown address/],
		[`[x](/${WERK}/entwurf)`, /Draft/],
	])('fails for %s', (body, reason) => {
		expect(() => check(body)).toThrow(reason)
	})

	it('checks a link from the other Strang, but not the anchors of its own page', () => {
		expect(() => check(`[x](/${WERK}/fehlt)`, 'wissensstadt/idee')).toThrow(/unknown address/)
		expect(() => check(`[x](#y) /${WERK}`, 'wissensstadt/idee')).not.toThrow()
	})
})
