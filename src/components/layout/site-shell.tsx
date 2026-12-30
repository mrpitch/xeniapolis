import { cn } from 'cn'
import type * as React from 'react'

import { Header } from '@/components/layout/header'
import { SiteFooter } from '@/components/layout/site-footer'
import {
	resolveOrtTitelByStationId,
	resolveRundgaengeMitStationen,
} from '@/components/reading-state/rundgaenge-mit-stationen'
import { WegeMenuStatus } from '@/components/reading-state/wege-menu-status'
import { pagefindOrigin } from '@/components/search/pagefind-origin'
import { SearchDialog } from '@/components/search/search-dialog'
import { contentGraph } from '@/lib/content'

interface SiteShellProps {
	// The page's document, whose Strang decides the header; undefined for a page without one, the 404 (graph.getHeader).
	documentId: string | undefined
	// `buehne` is a page that is one stage (issue #359): exactly as high as the window, up to
	// 1440px wide, and without the Footer.
	layout?: 'seite' | 'buehne'
	children: React.ReactNode
}

// The site Header and Footer (Kartei design system, Navigation), around
// every page's own content, capped to the 1280px the Header and Footer share
// (Container) — every route calls this except a Station page's
// (issue #120): its own Rundgang-Leiste takes the Header's place (it renders
// SiteFooter itself), so RootLayout stopped rendering them for every route
// alike.
function SiteShell({ documentId, layout = 'seite', children }: SiteShellProps) {
	const graph = contentGraph()
	const isBuehne = layout === 'buehne'
	const strangHeader = graph.getHeader(documentId)

	// For "Ihre Wege", which leads through the Wissensstadt and shows only there:
	// resolved once here, a ContentGraph can't cross into the Client Component.
	const hasWege = strangHeader.strang === 'wissensstadt'
	const rundgaenge = resolveRundgaengeMitStationen(graph)
	const wegeDaten = {
		rundgaenge,
		ortTitelByStationId: resolveOrtTitelByStationId(graph, rundgaenge),
		kapitel: graph.kapitel,
		leitthema: graph.leitthema,
	}

	const shell = (
		<>
			<Header
				siteName={graph.site.name}
				strangHeader={strangHeader}
				repositoryUrl={graph.site.repository}
				wege={hasWege && <WegeMenuStatus daten={wegeDaten} />}
				wegeMobile={
					hasWege && <WegeMenuStatus daten={wegeDaten} className="mb-2 w-full justify-start px-2" />
				}
			/>
			<div
				data-slot="site-content"
				className={cn('mx-auto w-full', isBuehne ? 'flex max-w-360 flex-1 flex-col' : 'max-w-7xl')}
				{...pagefindOrigin(graph, documentId)}
			>
				{children}
			</div>
			{!isBuehne && <SiteFooter documentId={documentId} />}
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
	// Any other page keeps no wrapper: Next scrolls to a page's first element when it opens.
	return isBuehne ? (
		<div data-slot="site-shell" className="flex min-h-dvh flex-col">
			{shell}
		</div>
	) : (
		shell
	)
}

export { SiteShell }
