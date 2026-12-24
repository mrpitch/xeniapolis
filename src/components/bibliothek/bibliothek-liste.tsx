import { cn } from 'cn'
import type * as React from 'react'
import { Suspense } from 'react'

import type { Seite } from '@/lib/content'
import { contentGraph } from '@/lib/content'
import { bodyImageComponents } from '@/mdx-components'

import { bibliothekRowFor } from './bibliothek-eintrag-props'
import { BibliothekInhalt } from './bibliothek-inhalt'
import { BibliothekListeClient } from './bibliothek-liste-client'
import { countBibliothekRows } from './bibliothek-typ'

interface BibliothekListeProps extends React.ComponentProps<'div'> {
	seite: Seite
	locale?: string
}

// `/wissensstadt/bibliothek`, the Bibliothek-Liste (Figma "A · Übersicht", epic #180
// issue #182): an Ortsleiste, a Seitenkopf, the "Alle | Aufsätze | Dossiers |
// Mosaik-Bausteine" tabs and the list itself, replacing the plain Seite the
// catch-all route rendered before. Every Aufsatz, Dossier and
// Mosaik-Baustein (`graph.bibliothekEintraege`) renders unconditionally; the
// Suspense boundary below is the one Client Component that reads the real
// `?typ=` once hydrated (bibliothek-liste-client.tsx) — its fallback, used
// for the static export's own build-time render, is the same markup fixed
// at "alle", so a reader with no JavaScript still sees the full list.
async function BibliothekListe({ seite, locale, className, ...props }: BibliothekListeProps) {
	const graph = contentGraph()
	const Body = await graph.getBody(seite.id, locale)

	const rows = graph.bibliothekEintraege.map((entry) => {
		const werkId = entry.kind === 'aufsatz' ? entry.document.werkId : undefined
		return bibliothekRowFor(entry, werkId ? graph.getWerk(werkId, locale) : undefined)
	})
	const counts = countBibliothekRows(rows)
	const shared = {
		seite,
		breadcrumbsBase: graph.getBreadcrumbs(seite.id),
		previous: graph.getPrevious(seite.id),
		next: graph.getNext(seite.id),
		counts,
		rows,
		alleIntro: <Body components={bodyImageComponents(seite.id)} />,
	}

	return (
		<div data-slot="bibliothek-liste" className={cn(className)} {...props}>
			<Suspense fallback={<BibliothekInhalt typ="alle" {...shared} />}>
				<BibliothekListeClient {...shared} />
			</Suspense>
		</div>
	)
}

export { BibliothekListe }
