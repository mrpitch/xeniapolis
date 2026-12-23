'use client'

import { cn } from 'cn'
import { usePathname } from 'next/navigation'
import type * as React from 'react'
import { useEffect, useId, useRef, useState } from 'react'

import { GithubLink } from '@/components/layout/github-link'
import { HeaderMenu } from '@/components/layout/header-menu'
import { Werkzeugleiste } from '@/components/layout/werkzeugleiste'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import type { MenuLink } from '@/lib/content'
import { t } from '@/lib/dictionary'

interface MobileHeaderProps extends React.ComponentProps<'header'> {
	// The compact Wortmarke and the Strang switcher.
	brand: React.ReactNode
	menu: readonly MenuLink[]
	hasAreas: boolean
	repositoryUrl: string
	wege?: React.ReactNode
}

// Xenia / Site / Header (Mobile) (Figma 36622:8752): an 80px navbar with the
// compact Wortmarke, the Strang switcher, the Werkzeugleiste (issue #163) and a
// menu button, without gaps, so that they fit at 390px; the open
// panel (36622:10621) drops down under it with the header Menu, the current
// area marked as on desktop. Takes the current path from the router and
// hands it to HeaderMenu.
//
// The panel stays in the markup and is hidden while closed, so the button's
// aria-controls always resolves. The panel is open only for the path it was
// opened on: following a link changes the path and closes it, with no effect.
//
// The panel also carries its own GitHub link (issue #164), as a floor under
// the Wortmarke, the Werkzeugleiste and the burger's combined navbar row:
// the Werkzeugleiste's own GitHub link hides below that width, this one
// shows instead — the two share one breakpoint, 428px (werkzeugleiste.tsx).
function MobileHeader({
	brand,
	menu,
	hasAreas,
	repositoryUrl,
	wege,
	className,
	...props
}: MobileHeaderProps) {
	const currentPath = usePathname()
	const [openedAt, setOpenedAt] = useState<string | null>(null)
	const open = openedAt === currentPath
	const panelId = useId()
	const buttonRef = useRef<HTMLButtonElement>(null)

	// Escape closes from anywhere on the page, not just from inside the header,
	// and hands focus back to the button.
	useEffect(() => {
		if (!open) return
		function handleKeyDown(event: KeyboardEvent) {
			if (event.key !== 'Escape') return
			setOpenedAt(null)
			buttonRef.current?.focus()
		}
		document.addEventListener('keydown', handleKeyDown)
		return () => document.removeEventListener('keydown', handleKeyDown)
	}, [open])

	function handleToggle() {
		setOpenedAt(open ? null : currentPath)
	}

	return (
		<header
			data-slot="mobile-header"
			className={cn('relative bg-background', className)}
			{...props}
		>
			<div className="flex h-20 items-center justify-between px-4">
				<div className="flex min-w-0 items-center">{brand}</div>
				<div className="flex shrink-0 items-center">
					<Werkzeugleiste repositoryUrl={repositoryUrl} className="gap-0" />
					<Button
						ref={buttonRef}
						variant="ghost"
						size="icon"
						aria-expanded={open}
						aria-controls={panelId}
						aria-label={open ? t('layout.closeMenu') : t('layout.openMenu')}
						onClick={handleToggle}
					>
						<Icon iconName={open ? 'x' : 'menu'} />
					</Button>
				</div>
			</div>
			{/* The header's own edge, as on desktop (header.tsx). The open panel ends in it instead. */}
			<div
				aria-hidden="true"
				hidden={open}
				className="absolute inset-x-0 bottom-0 h-1 bg-secondary in-[body:has([data-place-bar])]:hidden"
			/>
			<div
				id={panelId}
				hidden={!open}
				className="absolute inset-x-0 top-full z-50 border-b-4 border-secondary bg-background px-2 pb-4"
			>
				<GithubLink url={repositoryUrl} className="mb-2 ml-2 min-[428px]:hidden" />
				{wege}
				<HeaderMenu
					menu={menu}
					currentPath={currentPath}
					hasAreas={hasAreas}
					className="max-w-none"
					listClassName="flex-col items-stretch justify-start"
					linkClassName="w-full"
				/>
			</div>
		</header>
	)
}

export { MobileHeader, type MobileHeaderProps }
