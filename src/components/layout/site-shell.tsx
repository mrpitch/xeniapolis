import type * as React from 'react'

import { Header } from '@/components/layout/header'
import { SiteFooter } from '@/components/layout/site-footer'
import { Wortmarke } from '@/components/layout/wortmarke'
import {
	resolveOrtTitelByStationId,
	resolveRundgaengeMitStationen,
} from '@/components/reading-state/rundgaenge-mit-stationen'
import { WegeMenuStatus } from '@/components/reading-state/wege-menu-status'
import { SearchDialog } from '@/components/search/search-dialog'
import { contentGraph } from '@/lib/content'

interface SiteShellProps {
	// The page's document, whose Strang decides the Wortmarke and the header
	// Menu; undefined for a page without one, the 404 (graph.getHeader).
	documentId: string | undefined
	children: React.ReactNode
}

// The site Header and Footer (Kartei design system, Navigation), around
// every page's own content, capped to the 1280px the Header and Footer share
// (Container) — every route calls this except a Station page's
// (issue #120): its own Rundgang-Leiste takes the Header's place (it renders
// SiteFooter itself), so RootLayout stopped rendering them for every route
// alike.
function SiteShell({ documentId, children }: SiteShellProps) {
	const graph = contentGraph()
	const { tagline, homeUrl, menu } = graph.getHeader(documentId)
	const wortmarke = <Wortmarke name={graph.site.name} tagline={tagline} homeUrl={homeUrl} />

	// For "Ihre Wege": resolved once here, a ContentGraph can't cross into the
	// Client Component.
	const rundgaenge = resolveRundgaengeMitStationen(graph)
	const wegeDaten = {
		rundgaenge,
		ortTitelByStationId: resolveOrtTitelByStationId(graph, rundgaenge),
		kapitel: graph.kapitel,
		leitthema: graph.leitthema,
	}

	return (
		<>
			<Header
				wortmarke={wortmarke}
				menu={menu}
				repositoryUrl={graph.site.repository}
				wege={<WegeMenuStatus daten={wegeDaten} />}
				wegeMobile={<WegeMenuStatus daten={wegeDaten} className="mb-2 w-full justify-start" />}
			/>
			<div data-slot="site-content" className="mx-auto w-full max-w-7xl">
				{children}
			</div>
			<SiteFooter documentId={documentId} />
			{/* One dialog for both Werkzeugleiste triggers (desktop and mobile
			    Header): issue #281, Dialog.createHandle() connects them without a
			    shared ancestor closer than this. The empty-state links need the
			    Bibliothek and Stadtplan URLs from the content graph (ADR-0003),
			    which the Client Component below can't read itself. */}
			<SearchDialog
				fallbackLinks={{
					bibliothek: graph.getSeite(graph.areaIds.bibliothek)?.url,
					stadtplan: graph.getSeite(graph.areaIds.stadt)?.url,
				}}
			/>
		</>
	)
}

export { SiteShell }
