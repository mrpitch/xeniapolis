'use client'

import Link from 'next/link'

import { Button } from '@/components/ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuLinkItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Icon } from '@/components/ui/icons'
import type { StrangHeader } from '@/lib/content'
import { t } from '@/lib/dictionary'

interface StrangSwitchProps extends Pick<StrangHeader, 'strang' | 'straenge' | 'overviewUrl'> {
	siteName: string
	// The edge of the button the menu lines up with: its start from `lg`,
	// its end below, where the button sits too far right for the menu to fit.
	align: 'start' | 'end'
}

// Xenia / Site / Strang-Schalter with its Strang-Menü (Figma 37181:33592,
// 37181:33611): a button of its own beside the logo, so the logo stays a link.
// The menu links to the front page of each Strang it gets and checks the one the page
// belongs to; outside both, none. Its last entry leads to the Landingpage.
function StrangSwitch({ siteName, strang, straenge, overviewUrl, align }: StrangSwitchProps) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<Button
						variant="ghost"
						size="icon"
						className="aria-expanded:bg-secondary! aria-expanded:text-secondary-foreground"
						aria-label={t('layout.strangSwitch')}
					/>
				}
			>
				<Icon iconName="chevronDown" />
			</DropdownMenuTrigger>
			{/* Without room, the menu moves along the button instead of to its other edge. */}
			<DropdownMenuContent align={align} collisionAvoidance={{ align: 'shift' }} className="w-60">
				{straenge.map((link) => (
					<DropdownMenuLinkItem
						key={link.strang}
						aria-current={link.strang === strang ? 'true' : undefined}
						render={<Link href={link.url} />}
					>
						{link.label}
					</DropdownMenuLinkItem>
				))}
				{overviewUrl && (
					<DropdownMenuLinkItem render={<Link href={overviewUrl} />}>
						{t('layout.strangSwitchOverview', { name: siteName })}
					</DropdownMenuLinkItem>
				)}
			</DropdownMenuContent>
		</DropdownMenu>
	)
}

export { StrangSwitch }
