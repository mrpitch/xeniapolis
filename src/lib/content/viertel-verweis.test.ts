import { describe, expect, it } from 'vitest'

import { extractViertelVerweise, validateViertelVerweise } from './viertel-verweis'

const FILE = 'atelier-fuer-innovationen/ein-werk/eins/index.mdx'
const HAFEN = 'wissensstadt/stadt/hafen'
const VERWEIS = `<ViertelVerweis id="${HAFEN}" />`
const viertel = [
	{ id: HAFEN, draft: false },
	{ id: 'wissensstadt/stadt/entwurf', draft: true },
]

function check(body: string, { kind = 'teil', draft = false } = {}) {
	validateViertelVerweise(
		{ file: FILE, draft, isTeil: kind === 'teil' },
		body,
		viertel,
		(document) => !document.draft,
	)
}

describe('extractViertelVerweise', () => {
	it('names the heading each one stands under, with the anchor it has on the page', () => {
		const body = `## A. Hafen\n\n## A. Hafen\n\nText.\n\n${VERWEIS}\n\n### Stege\n\n${VERWEIS}\n`

		expect(extractViertelVerweise(FILE, body)).toEqual([
			{ viertelId: HAFEN, ueberschrift: { id: 'a-hafen-2', title: 'A. Hafen' } },
			{ viertelId: HAFEN, ueberschrift: { id: 'stege', title: 'Stege' } },
		])
	})

	it('finds none in a code block', () => {
		expect(extractViertelVerweise(FILE, `## A\n\n\`\`\`\n${VERWEIS}\n\`\`\`\n`)).toEqual([])
	})
})

describe('validateViertelVerweise', () => {
	it('passes a known Viertel under a heading', () => {
		expect(() => check(`## A\n\n${VERWEIS}`)).not.toThrow()
	})

	it.each([
		['an unknown Viertel', '## A\n\n<ViertelVerweis id="wissensstadt/stadt/fehlt" />', /fehlt/],
		['a Draft', '## A\n\n<ViertelVerweis id="wissensstadt/stadt/entwurf" />', /Draft/],
		['a missing ID', '## A\n\n<ViertelVerweis />', /plain string/],
		['a computed ID', '## A\n\n<ViertelVerweis id={"a" + b} />', /plain string/],
		['the same Viertel twice under a heading', `## A\n\n${VERWEIS}\n\n${VERWEIS}`, /twice/],
		['a place before the first heading', `${VERWEIS}\n\n## A`, /heading/],
	])('fails for %s, naming the file and the prop', (_case, body, reason) => {
		expect(() => check(body)).toThrow(reason)
		expect(() => check(body)).toThrow(`${FILE}: ViertelVerweis.id`)
	})

	it('lets a Draft name a Draft', () => {
		const body = '## A\n\n<ViertelVerweis id="wissensstadt/stadt/entwurf" />'
		expect(() => check(body, { draft: true })).not.toThrow()
	})

	it('fails outside a Teil, where the Viertel would not link back', () => {
		expect(() => check(VERWEIS, { kind: 'aufsatz' })).toThrow(/only .*Teil/)
	})
})
