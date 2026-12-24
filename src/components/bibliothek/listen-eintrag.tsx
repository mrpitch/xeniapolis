import { cn } from 'cn'
import Link from 'next/link'
import type * as React from 'react'

import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import { WerkLink } from '@/components/werk/werk-link'
import { t } from '@/lib/dictionary'
import { formatTwoDigits } from '@/lib/utils/format-two-digits'

interface BibliothekListenEintragProps extends React.ComponentProps<'li'> {
	nummer: number
	badge: string
	meta: string
	title: string
	text: string
	umfang: string
	werk?: { title: string; href: string }
	action: { label: string; href: string }
}

// Xenia / Bibliothek / Listen-Eintrag (component set 36793:17102; Desktop
// 36605:16773, Mobile 36793:17089; epic #180 issue #181): one row of the
// Bibliothek-Liste (`/wissensstadt/bibliothek`, issue #182) — its number, type Badge,
// meta line, title, text, the "Umfang" line and a "{Typ} lesen" action. One
// component renders both breakpoints: the row switches from a stacked card
// to a single line at `lg` (Kartei design system, Breakpoints), not two
// separate trees. The action's label and destination are the caller's own
// (epic #180: "Dossier lesen", "Aufsatz lesen", …), since this component
// knows nothing about which content kind it lists. A row with a `werk` links to
// it below the Umfang line (issue #322).
//
// Below `lg`, Figma's own Mobile variant (36793:17089) pairs the number with
// the Badge/meta/title block in one row ("Zeile"), not stacked below it; the
// number-plus-title wrapper below switches to `contents` at `lg` so its two
// children rejoin the single-line row as plain siblings of the text column
// and the action, instead of nesting a second flex row inside the first.
// Figma Desktop (36605:16773) gives the title column a fixed 420px of its own
// 1248px frame (a ~40/60 split against the text column); a percentage
// (`w-2/5`) instead of that literal pixel value keeps the same split when
// this row sits in a narrower column than Figma's own full-bleed instance,
// such as this ticket's own Inhaltsseite-layout fixture (issue #181).
function BibliothekListenEintrag({
	nummer,
	badge,
	meta,
	title,
	text,
	umfang,
	werk,
	action,
	className,
	...props
}: BibliothekListenEintragProps) {
	return (
		<li
			data-slot="bibliothek-listen-eintrag"
			className={cn(
				'flex flex-col gap-3 border-b border-border py-6 last:border-b-0 lg:flex-row lg:items-start lg:gap-10 lg:py-8',
				className,
			)}
			{...props}
		>
			<div className="flex items-start gap-4 lg:contents">
				<span className="shrink-0 font-heading text-4xl text-muted-foreground lg:w-10">
					{formatTwoDigits(nummer)}
				</span>
				<div className="flex flex-col gap-2.5 lg:w-2/5 lg:shrink-0">
					<div className="flex flex-wrap items-center gap-2">
						<Badge variant="outline">{badge}</Badge>
						<span className="font-mono text-xs text-muted-foreground">{meta}</span>
					</div>
					<p className="font-heading text-4xl text-foreground">{title}</p>
				</div>
			</div>
			<div className="flex flex-1 flex-col gap-3.5">
				<p className="font-serif text-xl text-foreground">{text}</p>
				<p className="font-mono text-xs text-muted-foreground">{umfang}</p>
				{werk && (
					<WerkLink href={werk.href} data-pagefind-ignore="">
						{t('werk.zumWerk', { werk: werk.title })}
					</WerkLink>
				)}
			</div>
			<Link href={action.href} className={cn(buttonVariants({ variant: 'default' }), 'self-start')}>
				{action.label}
				<Icon iconName="arrowRight" data-icon="inline-end" />
			</Link>
		</li>
	)
}

export { BibliothekListenEintrag }
