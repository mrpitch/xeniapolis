import { cn } from 'cn'
import Link from 'next/link'
import type * as React from 'react'

import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Icon } from '@/components/ui/icons'

interface GangartKarteLink {
	readonly label: string
	readonly href: string
}

interface GangartKarteProps extends Omit<React.ComponentProps<'div'>, 'title'> {
	readonly badge: string
	readonly title: string
	readonly primary: GangartKarteLink
	readonly secondary: GangartKarteLink
	readonly previous?: GangartKarteLink
	readonly next?: GangartKarteLink
	// The Fortschritt bar and bookmark line (Figma T02 Gangarten frame
	// 36586:9180, "Stationen 0–2 gesehen …, Ihr Lesezeichen: …", issue #198):
	// a GangartKarteSchauenStatus/GangartKarteLesenStatus client wrapper,
	// hidden in the Figma file itself (and so left out here) until the
	// reader has a Lesezeichen in this Gangart.
	readonly lesezeichen?: React.ReactNode
}

// Xenia / Viertel / Gangart-Karte (Figma 36698:47266, the kit Card, issue
// #97): one Gangart (glossary) through this Viertel — Schauen or Lesen — its
// Rundgang's or Themen-Weg's name, its Station or Kapitel here, and the way
// onward. `lesezeichen` is the optional Fortschritt bar and bookmark line
// between them (issue #198); without it (the Erstbesuch default) the
// Footer sits directly below the Header, the same borderless card issue
// #97 first built. `lesezeichen`'s own wrapper renders nothing until
// hydration resolves a Lesezeichen — this Server Component can't know that
// yet, so the Content/Footer pairing can't switch on a JS prop check alone
// (`lesezeichen` is a truthy element either way). `peer`/`empty:` react to
// the Content div's real DOM emptiness instead (Tailwind conventions,
// "Parent and sibling state"), which flips once the client wrapper fills it
// in, giving the Erstbesuch look exactly until then.
function GangartKarte({
	badge,
	title,
	primary,
	secondary,
	previous,
	next,
	lesezeichen,
	className,
	...props
}: GangartKarteProps) {
	return (
		<Card data-slot="gangart-karte" className={cn('flex-1', className)} {...props}>
			<CardHeader>
				<Badge variant="secondary">{badge}</Badge>
				<CardTitle>{title}</CardTitle>
			</CardHeader>
			{lesezeichen && (
				<CardContent className="peer/lesezeichen empty:hidden">{lesezeichen}</CardContent>
			)}
			<CardFooter
				className={cn(
					'flex flex-col items-start gap-3',
					lesezeichen
						? 'peer-empty/lesezeichen:border-t-0 peer-empty/lesezeichen:bg-transparent'
						: 'border-t-0 bg-transparent',
				)}
			>
				<div className="flex flex-wrap items-center gap-3">
					<Link href={primary.href} className={buttonVariants({ variant: 'default', size: 'sm' })}>
						{primary.label}
						<Icon iconName="arrowRight" data-icon="inline-end" />
					</Link>
					<Link
						href={secondary.href}
						className={buttonVariants({ variant: 'outline', size: 'sm' })}
					>
						{secondary.label}
						<Icon iconName="arrowRight" data-icon="inline-end" />
					</Link>
				</div>
				{(previous !== undefined || next !== undefined) && (
					<div data-pagefind-ignore="" className="flex flex-wrap items-center gap-3">
						{previous && (
							<Link
								href={previous.href}
								className={buttonVariants({ variant: 'ghost', size: 'sm' })}
							>
								<Icon iconName="arrowLeft" data-icon="inline-start" />
								{previous.label}
							</Link>
						)}
						{next && (
							<Link href={next.href} className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
								{next.label}
								<Icon iconName="arrowRight" data-icon="inline-end" />
							</Link>
						)}
					</div>
				)}
			</CardFooter>
		</Card>
	)
}

export { GangartKarte, type GangartKarteLink, type GangartKarteProps }
