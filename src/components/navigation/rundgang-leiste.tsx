import { cn } from 'cn'
import Link from 'next/link'
import type * as React from 'react'

import { Wortmarke } from '@/components/layout/wortmarke'
import { FortschrittStatus } from '@/components/reading-state/fortschritt-status'
import { buttonVariants } from '@/components/ui/button'
import { MonoLabel } from '@/components/ui/mono-label'
import { Separator } from '@/components/ui/separator'
import type { Rundgang, Station } from '@/lib/content'
import { contentGraph, shortTitleOrTitle } from '@/lib/content'
import { t } from '@/lib/dictionary'

interface RundgangLeisteProps extends React.ComponentProps<'div'> {
	rundgang: Rundgang
	station: Station
	// The Rundgang's Stationen in route order — FortschrittStatus's own input
	// for counting the reader's real gelesen Stationen (issue #196), not just
	// read here.
	stationen: readonly Station[]
}

// Xenia / Rundgang / Rundgang-Leiste (Figma component set 36625:9356, issue
// #120): a Station page's own top bar, replacing the site Header there — the
// Wortmarke, the Rundgang's name, a Fortschritt filled to the reader's own
// gelesen count (FortschrittStatus, issue #196), "Station n von N · Name",
// "noch ca. n Min.", and the "Route" / "Rundgang beenden" actions. Figma's
// own two variants (Breakpoint=Desktop, Breakpoint=Mobile) switch at `lg`
// (kartei-design-system.md, Breakpoints:
// "Rundgang-Eintrag, Rundgang-Leiste"), the same as Header/Footer and most
// other components — not `xl` as its 1024 frame's own wrapped single-row
// Desktop instance might suggest at a glance.
function RundgangLeiste({
	rundgang,
	station,
	stationen,
	className,
	...props
}: RundgangLeisteProps) {
	// "Rundgang beenden" leads to the Rundgänge-Hub, distinct from `rundgang.url`,
	// the one Rundgang's own Rundgang-Übersicht "Route" already links to.
	const graph = contentGraph()
	const hub = graph.getSeite(graph.areaIds.rundgaenge)
	if (!hub) throw new Error(`RundgangLeiste: unknown Seite ID: ${graph.areaIds.rundgaenge}`)

	const { homeUrl } = graph.getHeader(station.id)

	return (
		<div
			data-slot="rundgang-leiste"
			className={cn(
				'flex flex-col gap-4 border-b border-border bg-background px-5 py-4 lg:flex-row lg:items-center lg:gap-6 lg:px-24',
				className,
			)}
			{...props}
		>
			<div className="flex shrink-0 items-center gap-4">
				<Wortmarke name={graph.site.name} homeUrl={homeUrl} size="leiste" className="shrink-0" />
				<Separator orientation="vertical" role="presentation" className="h-8" />
				<div className="flex flex-col gap-0.5">
					<MonoLabel>{t('rundgangLeiste.eyebrow')}</MonoLabel>
					<p className="text-sm font-semibold text-foreground">{shortTitleOrTitle(rundgang)}</p>
				</div>
			</div>

			<div className="flex flex-1 flex-col gap-2 lg:flex-row lg:items-center lg:gap-6">
				<FortschrittStatus
					total={station.lastNumber}
					stationen={stationen}
					current={station}
					className="lg:flex-1"
				/>
				<div className="flex items-center justify-between gap-4 lg:shrink-0">
					<p className="text-sm font-medium text-foreground">
						{t('rundgangLeiste.position', {
							number: station.number,
							total: station.lastNumber,
							title: shortTitleOrTitle(station),
						})}
					</p>
					<p className="text-sm text-muted-foreground">
						{t('rundgangLeiste.restzeit', { n: station.remainingMinutes })}
					</p>
				</div>
			</div>

			<div className="flex shrink-0 items-center gap-3">
				<Link
					href={`${rundgang.url}#route`}
					className={buttonVariants({ variant: 'ghost', size: 'sm' })}
				>
					{t('rundgangLeiste.route')}
				</Link>
				<Link href={hub.url} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
					{t('rundgangLeiste.beenden')}
				</Link>
			</div>
		</div>
	)
}

export { RundgangLeiste }
