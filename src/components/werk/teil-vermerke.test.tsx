import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { buildContentGraph } from '@/lib/content'

import { TeilVermerke } from './teil-vermerke'

const graph = buildContentGraph(
	path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__/werk-detail-valid'),
)

function teilOf(slug: string) {
	const teil = graph.getTeil(`atelier-fuer-innovationen/ein-werk/${slug}`)
	if (!teil) throw new Error(`fixture missing the Teil ${slug}`)
	return teil
}

function lines(teil: ReturnType<typeof teilOf>) {
	const html = renderToStaticMarkup(<TeilVermerke teil={teil} />)
	return [...html.matchAll(/<p [^>]*>(.*?)<\/p>/g)].map(([, line]) => line)
}

describe('TeilVermerke', () => {
	it('says that a Teil is not worked in, and keeps its Vermerk', () => {
		const notizen = teilOf('notizen')

		expect(lines(notizen)).toEqual(['Nicht eingearbeitet'])
		expect(lines({ ...notizen, vermerk: 'Entwurf' })).toEqual(['Nicht eingearbeitet', 'Entwurf'])
	})

	it('shows the Vermerk of a Teil with missing chapters', () => {
		expect(lines(teilOf('bruchstueck'))).toEqual(['Zwei von drei Kapiteln fehlen'])
	})

	it('leaves the gap to the chapter that carries its mark', () => {
		expect(lines(teilOf('erster-teil'))).toEqual([])
	})

	it('names the gap itself when no chapter carries a mark', () => {
		expect(lines({ ...teilOf('erster-teil'), outline: [] })).toEqual(['Lücke'])
	})

	it('names a gap before the first chapter, whatever else the Teil says about itself', () => {
		const opening = { hasOpeningGap: true }

		expect(lines({ ...teilOf('zweiter-teil'), ...opening })).toEqual(['Lücke'])
		expect(lines({ ...teilOf('erster-teil'), ...opening })).toEqual(['Lücke'])
		expect(lines({ ...teilOf('bruchstueck'), ...opening })).toEqual([
			'Zwei von drei Kapiteln fehlen',
			'Lücke',
		])
		expect(lines({ ...teilOf('notizen'), ...opening })).toEqual(['Nicht eingearbeitet', 'Lücke'])
	})

	it('names that gap once when the Vermerk already says it', () => {
		const teil = { ...teilOf('zweiter-teil'), vermerk: 'Lücke', hasOpeningGap: true }

		expect(lines(teil)).toEqual(['Lücke'])
	})

	it('shows nothing for a complete Teil', () => {
		expect(lines(teilOf('zweiter-teil'))).toEqual([])
	})
})
