import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'
import Link from 'next/link'
import type * as React from 'react'

import { LogoMarke } from '@/components/ui/logo-marke'

// A size sets the Marke and the site name; the tagline is always 12px.
const wortmarkeVariants = cva('inline-flex items-center', {
	variants: {
		size: {
			// The desktop header and the footer (Figma 36577:16140).
			default: 'gap-3 text-[28px] *:data-[slot=logo-marke]:size-12',
			// The mobile header (Figma 37181:51184): leaves room for the Strang switcher at 390px.
			kompakt: 'gap-2 text-[28px] *:data-[slot=logo-marke]:size-8',
			// The Rundgang-Leiste's "Marke" (Figma 36625:9356).
			leiste: 'gap-3 text-2xl *:data-[slot=logo-marke]:size-8',
		},
	},
	defaultVariants: { size: 'default' },
})

interface WortmarkeProps
	extends Omit<React.ComponentProps<typeof Link>, 'href'>, VariantProps<typeof wortmarkeVariants> {
	name: string
	// Both from `graph.getHeader`. No tagline outside the two Stränge, and none in
	// the Rundgang-Leiste, where the Rundgang's own name stands beside the logo.
	homeUrl: string
	tagline?: string
}

// Xenia / Site / Wortmarke: the Marke (Variante B), then the site name over the
// tagline of the page's Strang, one link. Its own component (Kartei design
// system, Navigation) so the headers, the footer and the Rundgang-Leiste share
// one implementation. The name's 28px is Figma's own size, between the scale's
// text-2xl and text-3xl.
function Wortmarke({ name, homeUrl, tagline, size, className, ...props }: WortmarkeProps) {
	return (
		<Link
			data-slot="wortmarke"
			href={homeUrl}
			className={cn(wortmarkeVariants({ size }), className)}
			{...props}
		>
			<LogoMarke className="shrink-0" />
			<span className="flex flex-col">
				<span className="font-heading leading-none tracking-[-0.01em] text-foreground">{name}</span>
				{tagline && <span className="font-mono text-xs text-muted-foreground">{tagline}</span>}
			</span>
		</Link>
	)
}

export { Wortmarke, wortmarkeVariants }
