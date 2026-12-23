import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'
import Link from 'next/link'
import type * as React from 'react'

import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'

// The Chronik tells its entries in the source's words, so in Literata. The
// Werkgeschichte (issue #321) is written by the editors, so its text is interface
// prose (kartei-design-system.md, Source Text Rule); a long meta line wraps beside
// its Badge, not below it.
const zeitleistenJahrVariants = cva('font-heading text-4xl', {
	variants: { variant: { chronik: 'text-muted-foreground', werkgeschichte: 'text-foreground' } },
	defaultVariants: { variant: 'chronik' },
})

const zeitleistenMetaVariants = cva('flex items-center gap-2.5', {
	variants: { variant: { chronik: 'flex-wrap', werkgeschichte: '' } },
	defaultVariants: { variant: 'chronik' },
})

const zeitleistenTextVariants = cva('text-base text-muted-foreground', {
	variants: { variant: { chronik: 'font-serif', werkgeschichte: '' } },
	defaultVariants: { variant: 'chronik' },
})

interface ChronikZeitleistenEintragProps
	extends React.ComponentProps<'li'>, VariantProps<typeof zeitleistenTextVariants> {
	// Set only on the first item of a `jahr` (ChronikTimeline's own grouping):
	// the year label shows once per year (epic #180 user story 30), not once
	// per entry — a repeat still reserves the Desktop year column's width, so
	// the dot-and-line stays aligned with every entry below it.
	jahr?: number
	// The Badge, left out for an entry without one.
	typ?: string
	meta: string
	title: string
	titleId?: string
	text: string
	action?: { label: string; href: string }
	// The timeline's own last entry draws no connecting line below its dot
	// (epic #180 user story 33, "the timeline ends cleanly").
	isLast?: boolean
}

// Xenia / Chronik / Zeitleisten-Eintrag (component set 36793:17116; Desktop
// 36611:8446, Mobile 36793:17103; epic #180 issue #187): one row of the
// Chronik's "Meilensteine" timeline — a year, a dot-and-line, its type
// Badge, meta line, title, text and an optional button. One component
// renders both breakpoints, switching at `md` (Figma's own Desktop/Mobile
// split): the year sits in its own column beside the dot-and-line at `md`
// and up, and above the Badge row, inside the content column, below it —
// the dot-and-line itself stays the same column in both. `children` stand below
// the text and the button.
function ChronikZeitleistenEintrag({
	variant,
	jahr,
	typ,
	meta,
	title,
	titleId,
	text,
	action,
	isLast,
	className,
	children,
	...props
}: ChronikZeitleistenEintragProps) {
	return (
		<li
			data-slot="chronik-zeitleisten-eintrag"
			className={cn('flex gap-4 md:gap-6', className)}
			{...props}
		>
			<span
				className={cn(
					zeitleistenJahrVariants({ variant }),
					'hidden shrink-0 pt-1 md:block md:w-36',
				)}
				aria-hidden={jahr === undefined ? true : undefined}
			>
				{jahr}
			</span>
			<div className="flex w-3 shrink-0 flex-col items-center">
				<span className="mt-2 size-3 shrink-0 rounded-full bg-primary" />
				{!isLast && <span className="w-px flex-1 bg-border" />}
			</div>
			<div
				className={cn(
					'flex min-w-0 flex-1 flex-col gap-2.5 pb-10 md:pb-12',
					isLast && 'pb-0 md:pb-0',
				)}
			>
				{jahr !== undefined && (
					<span className={cn(zeitleistenJahrVariants({ variant }), 'md:hidden')}>{jahr}</span>
				)}
				<div className={cn(zeitleistenMetaVariants({ variant }))}>
					{typ !== undefined && <Badge variant="outline">{typ}</Badge>}
					<span className="font-mono text-xs text-muted-foreground">{meta}</span>
				</div>
				<p id={titleId} className="heading-sm text-foreground">
					{title}
				</p>
				<p className={cn(zeitleistenTextVariants({ variant }))}>{text}</p>
				{action && (
					<Link
						href={action.href}
						className={cn(buttonVariants({ variant: 'outline', size: 'xs' }), 'self-start')}
					>
						{action.label}
					</Link>
				)}
				{children}
			</div>
		</li>
	)
}

export {
	ChronikZeitleistenEintrag,
	zeitleistenJahrVariants,
	zeitleistenMetaVariants,
	zeitleistenTextVariants,
}
