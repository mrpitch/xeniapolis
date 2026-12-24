import type * as React from 'react'

import { SiteFooter } from '@/components/layout/site-footer'
import { RundgangLeiste } from '@/components/navigation/rundgang-leiste'
import { Tagline } from '@/components/pro-blocks/landing-page/tagline'
import { StationsnavigationStatus } from '@/components/reading-state/stationsnavigation-status'
import { VisitRecorder } from '@/components/reading-state/visit-recorder'
import { pagefindOrigin } from '@/components/search/pagefind-origin'
import { RichText } from '@/components/ui/rich-text'
import type { Station } from '@/lib/content'
import { contentGraph } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { bodyImageComponents } from '@/mdx-components'

import { buildStationGangart, resolveOrt } from './gangarten'
import { StationGangartSwitch } from './station-gangart-switch'
import { StationsBuehne } from './stations-buehne'

interface StationDetailProps extends React.ComponentProps<'div'> {
	station: Station
	locale?: string
}

// A Station's own page content, walking mode (Figma T06, issues #120, #121):
// its own layout, without the site Header (page.tsx leaves SiteShell out) —
// the Rundgang-Leiste takes its place — but with the site Footer below.
// Leiste, Stations-Bühne and Stationsnavigation sit in one frame capped at
// 1280px (Container's width) and, from `xl`, exactly one viewport tall: the
// Stations-Bühne and the text scroll inside it, so the illustration and the
// Stationsnavigation stay in view; the Footer follows below the frame. Under
// `xl` the page scrolls as a whole. In the frame: the Stations-Bühne beside the Stadtführer text (tagline,
// title, MDX body) and — at an Ort — the Gangart switch into the Leitthema's
// own Lesen Gangart, then the Stationsnavigation; shared between the
// dedicated German route and the catch-all route's localized rendering
// (issue #36). The illustration/text split switches at `xl`
// (kartei-design-system.md, Breakpoints: "Stations-Bühne"). The heading is
// the full title, not the Short title (issue #23), same as AbschnittDetail's
// own; Short title stays for neighbor labels and the Illustration's
// accessible name.
async function StationDetail({ station, locale, ...props }: StationDetailProps) {
	const graph = contentGraph()
	const Body = await graph.getBody(station.id, locale)
	const rundgang = graph.getRundgang(station.rundgangId)
	if (!rundgang) throw new Error(`StationDetail: unknown Rundgang ID: ${station.rundgangId}`)
	const stationen = graph.getStationenByRundgang(rundgang.id)
	const ort = resolveOrt(graph, station.ortId)
	const gangart = ort && buildStationGangart(graph, ort)

	return (
		<div data-slot="station-detail" {...pagefindOrigin(graph, station.id)} {...props}>
			<VisitRecorder pageId={station.id} />
			<div className="mx-auto flex w-full max-w-7xl flex-col xl:h-dvh">
				<RundgangLeiste rundgang={rundgang} station={station} stationen={stationen} />
				<div className="flex w-full flex-col xl:min-h-0 xl:flex-1 xl:flex-row">
					<StationsBuehne
						station={station}
						rundgang={rundgang}
						ort={ort}
						viertel={graph.viertel}
						zentrum={graph.zentrum}
						className="xl:overflow-y-auto"
					/>
					<div className="flex flex-1 flex-col gap-5 px-5 py-12 xl:overflow-y-auto xl:px-16 xl:py-20">
						<Tagline>
							{t('stationDetail.tagline', {
								number: station.number,
								total: station.lastNumber,
							})}
						</Tagline>
						{/* 40px, 48px from `xl`: the H1 size drawn in Figma T06's Station frame;
					    no heading token matches it. */}
						<h1 className="font-heading text-[40px] leading-none tracking-[-0.02em] text-foreground xl:text-[48px]">
							{station.title}
						</h1>
						<RichText>
							<Body components={bodyImageComponents(station.id)} />
						</RichText>
						{gangart && <StationGangartSwitch gangart={gangart} />}
					</div>
				</div>
				<StationsnavigationStatus rundgang={rundgang} stationen={stationen} current={station} />
			</div>
			<SiteFooter documentId={station.id} />
		</div>
	)
}

export { StationDetail }
