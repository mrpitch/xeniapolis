import path from 'node:path'
import { fileURLToPath } from 'node:url'

import type * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { evaluateBody } from '@/components/teil/__fixtures__/render-body'
import { buildContentGraph } from '@/lib/content'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const fixtureGraph = buildContentGraph(path.join(fixturesDir, 'teil-detail-valid'))
// The real getBody imports MDX from src/content, which a fixture directory isn't part of.
const getBody = vi.fn(async (): Promise<() => React.ReactNode> => () => null)
const graph = { ...fixtureGraph, getBody } as unknown as typeof fixtureGraph

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => graph,
}))

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {} }) }))

const { TeilDetail } = await import('./teil-detail')

async function render(slug: string) {
	const teil = graph.getTeil(`atelier-fuer-innovationen/ein-werk/${slug}`)
	if (!teil) throw new Error(`fixture missing Teil ${slug}`)
	return renderToStaticMarkup(await TeilDetail({ teil }))
}

describe('TeilDetail', () => {
	it('names the Werk, the number and the title, and links the neighbours', async () => {
		const html = await render('erster-teil')

		expect(html).toContain('Ein Werk · Teil I<')
		expect(html).toContain('Erster Teil')
		expect(html).toContain('href="/atelier-fuer-innovationen/ein-werk/prolog"')
		expect(html).toContain('← Prolog')
		expect(html).toContain('In diesem Teil fehlt Text.')
	})

	it('takes the date of a Teil without its own from the Werk', async () => {
		expect(await render('erster-teil')).toContain(
			'Stand:\u00a0Januar 1991 · 1\u00a0Wort · 1\u00a0Min.',
		)
		expect(await render('prolog')).toContain(
			'Stand:\u00a0Frühjahr 1990 · 1\u00a0Wort · 1\u00a0Min.',
		)
	})

	it('links the neighbours at the end of the text as well', async () => {
		const html = await render('erster-teil')

		expect(html.slice(html.indexOf('data-slot="weiterlesen"'))).toContain(
			'href="/atelier-fuer-innovationen/ein-werk/prolog"',
		)
	})

	it('lists the footnotes between the text and the neighbours, if there are any', async () => {
		expect(await render('erster-teil')).not.toContain('Fußnoten')

		getBody.mockResolvedValueOnce(() => evaluateBody('Text<Fussnote>Eine Notiz.</Fussnote>\n'))
		const html = await render('erster-teil')
		const places = ['data-nummer="1"', 'Eine Notiz.', 'data-slot="weiterlesen"'].map((part) =>
			html.indexOf(part),
		)

		expect(places).not.toContain(-1)
		expect(places).toEqual(places.toSorted((a, b) => a - b))
	})

	it('puts the state between the title and the date', async () => {
		const html = await render('notizen')
		const places = ['</h1>', 'data-slot="vermerk"', 'data-slot="stand-vermerk"'].map((part) =>
			html.indexOf(part),
		)

		expect(places).not.toContain(-1)
		expect(places).toEqual(places.toSorted((a, b) => a - b))
	})

	it('links the Werkgeschichte only from a Werk with several Fassungen', async () => {
		expect(await render('prolog')).toContain(
			'href="/atelier-fuer-innovationen/werkgeschichte#ein-werk"',
		)
		const other = graph.getTeil('atelier-fuer-innovationen/zweites-werk/der-text')
		if (!other) throw new Error('fixture missing the second Werk')
		expect(renderToStaticMarkup(await TeilDetail({ teil: other }))).not.toContain(
			'Zur Werkgeschichte',
		)
	})

	it('gives a Prolog no number and says nothing about a complete manuscript', async () => {
		const html = await render('prolog')

		expect(html).toContain('Ein Werk · Prolog<')
		expect(html).not.toContain('fehlt Text')
	})

	it('links no neighbour from a Teil that is not worked in, and says so', async () => {
		const html = await render('notizen')

		expect(html).toContain('Ein Werk · Anhang<')
		expect(html).toContain('nicht in die Reihe der Teile eingearbeitet')
		expect(html).not.toContain('data-slot="weiterlesen"')
		expect(html).not.toContain('Prolog →')
		expect(html).not.toContain('← ')
	})
})
