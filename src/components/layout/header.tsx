import { cn } from 'cn'
import type * as React from 'react'

import { Container } from '@/components/layout/container'
import { HeaderNav } from '@/components/layout/header-nav'
import { MobileHeader } from '@/components/layout/mobile-header'
import { StrangSwitch } from '@/components/layout/strang-switch'
import { Werkzeugleiste } from '@/components/layout/werkzeugleiste'
import { Wortmarke } from '@/components/layout/wortmarke'
import { Separator } from '@/components/ui/separator'
import type { StrangHeader } from '@/lib/content'

interface HeaderProps extends React.ComponentProps<'header'> {
	siteName: string
	// What the page's Strang decides (`graph.getHeader`).
	strangHeader: StrangHeader
	repositoryUrl: string
	// "Ihre Wege" (WegeMenuStatus), once for the desktop row and once for the
	// mobile panel, which styles it as a full-width row.
	wege?: React.ReactNode
	wegeMobile?: React.ReactNode
}

// Xenia / Site / Header (Figma 36577:16643): the Wortmarke with the Strang
// switcher beside it, the header Menu with the reader's current area marked, and
// the Werkzeugleiste (issue #163). Stays a Server Component: HeaderNav, the
// switcher and the Werkzeugleiste's Darstellung control are the only parts that
// need the browser. From 1024px up (`lg`); below it the mobile header takes over.
function Header({
	siteName,
	strangHeader: { strang, tagline, homeUrl, menu, straenge, overviewUrl },
	repositoryUrl,
	wege,
	wegeMobile,
	className,
	...props
}: HeaderProps) {
	const wortmarke = { name: siteName, tagline, homeUrl }
	const strangSwitch = { siteName, strang, straenge, overviewUrl }

	return (
		<>
			<header
				data-slot="header"
				className={cn('relative hidden h-20 items-center bg-background lg:flex', className)}
				{...props}
			>
				{/* Tighter below `xl`: at 1024px the six areas of the Wissensstadt and
				    "Ihre Wege" only just fit beside the switcher. */}
				<Container className="flex items-center justify-between gap-4 xl:gap-12">
					<div className="flex shrink-0 items-center gap-2">
						<Wortmarke {...wortmarke} />
						<StrangSwitch {...strangSwitch} align="start" />
					</div>
					<div className="flex items-center gap-2 xl:gap-4">
						<HeaderNav menu={menu} hasAreas={strang !== undefined} />
						{wege}
						<Separator orientation="vertical" role="presentation" />
						<Werkzeugleiste repositoryUrl={repositoryUrl} />
					</div>
				</Container>
				{/* The header's own edge, secondary and edge to edge. A page with a Place bar
				    draws the same line under that bar instead (PlaceBar), so this one hides. */}
				<div
					aria-hidden="true"
					className="absolute inset-x-0 bottom-0 h-1 bg-secondary in-[body:has([data-place-bar])]:hidden"
				/>
			</header>
			<MobileHeader
				brand={
					<>
						<Wortmarke {...wortmarke} size="kompakt" className="min-w-0" />
						<StrangSwitch {...strangSwitch} align="end" />
					</>
				}
				menu={menu}
				hasAreas={strang !== undefined}
				repositoryUrl={repositoryUrl}
				wege={wegeMobile}
				className="lg:hidden"
			/>
		</>
	)
}

export { Header }
