import Link from 'next/link'
import type * as React from 'react'

import { PageSection } from '@/components/layout/page-section'
import { SectionTitle } from '@/components/layout/section-title'
import { Illustration } from '@/components/ui/illustration'
import { ItemMedia, NachbarItem } from '@/components/ui/item'
import type { NavigationLink, Viertel, Zentrum } from '@/lib/content'
import { t } from '@/lib/dictionary'

import { MiniStadtplan } from './mini-stadtplan'

interface WeiterImStadtplanProps {
	viertel: readonly Viertel[]
	zentrum: Zentrum | undefined
	aktuellId: string
	// "Weiter im Stadtplan" (the Viertel page's own number in it) or
	// "Der Stadtplan geht weiter" (the Zentrum's own title) — each page's own
	// wording, the Mini-Stadtplan and the two neighbour Items beneath it stay
	// the same shape either way.
	title: React.ReactNode
	// The Zentrum page wraps around the Stadtplan's own ends (the last
	// Viertel as "previous", the first as "next" — its own navigation model,
	// out of this issue's scope); the Viertel page takes its real previous
	// and next neighbour. Either may be undefined.
	previous: NavigationLink | undefined
	next: NavigationLink | undefined
}

function weiterItem(nachbar: NavigationLink, description: string) {
	return (
		<NachbarItem
			render={<Link href={nachbar.url} />}
			className="flex-1"
			media={
				<ItemMedia className="size-11">
					<Illustration id={nachbar.id} label={nachbar.title} />
				</ItemMedia>
			}
			title={nachbar.title}
			description={description}
		/>
	)
}

// The "Weiter im Stadtplan" section (issue #247): the Mini-Stadtplan beside
// this section's own title, then the previous and next neighbour Items —
// shared between the Zentrum and the Viertel page (issues #96, #98).
function WeiterImStadtplan({
	viertel,
	zentrum,
	aktuellId,
	title,
	previous,
	next,
}: WeiterImStadtplanProps) {
	return (
		<PageSection data-slot="weiter-im-stadtplan-section" data-pagefind-ignore="">
			<div className="mb-10 flex flex-wrap items-center gap-6">
				<MiniStadtplan viertel={viertel} zentrum={zentrum} aktuellId={aktuellId} />
				<SectionTitle tagline={t('weiterImStadtplan.tagline')} title={title} />
			</div>
			<div className="flex flex-col gap-3 sm:flex-row">
				{previous && weiterItem(previous, t('weiterImStadtplan.vorheriges'))}
				{next && weiterItem(next, t('weiterImStadtplan.naechstes'))}
			</div>
		</PageSection>
	)
}

export { WeiterImStadtplan }
