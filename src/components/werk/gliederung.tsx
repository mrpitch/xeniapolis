'use client'

import { cn } from 'cn'
import Link from 'next/link'
import * as React from 'react'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import type { OutlineEintrag } from '@/lib/content'
import { t } from '@/lib/dictionary'

interface GliederungProps extends React.ComponentProps<'div'> {
	teilUrl: string
	outline: readonly OutlineEintrag[]
	// The ID of the element that names the Teil, so that every switch on the page
	// is described by its own Teil.
	describedBy: string
	defaultOpen?: boolean
}

interface Chapter {
	readonly entry: OutlineEintrag
	readonly subchapters: readonly OutlineEintrag[]
}

// An H3 before the first H2 has no chapter above it, so it stands for itself
// and stays visible when the subchapters are hidden.
function groupByChapter(outline: readonly OutlineEintrag[]): Chapter[] {
	const firstChapter = outline.findIndex(({ level }) => level === 2)
	const starts = outline.flatMap((entry, index) =>
		entry.level === 2 || firstChapter === -1 || index < firstChapter ? [index] : [],
	)
	return starts.map((start, position) => ({
		entry: outline[start],
		subchapters: outline.slice(start + 1, starts[position + 1]),
	}))
}

function Gliederungspunkt({
	teilUrl,
	entry,
	hasGap,
}: {
	teilUrl: string
	entry: OutlineEintrag
	hasGap: boolean
}) {
	return (
		<Link
			data-slot="gliederungspunkt"
			href={`${teilUrl}#${entry.id}`}
			className={cn(
				'flex items-start gap-2 rounded-sm px-2 py-3 text-sm outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring md:py-1.5',
				entry.level === 2 ? 'text-foreground' : 'ml-4 pl-6 text-muted-foreground',
			)}
		>
			<span className="min-w-0 flex-1">{entry.title}</span>
			{hasGap && (
				<span className="shrink-0 font-mono text-xs leading-5 text-muted-foreground">
					{t('werk.luecke')}
				</span>
			)}
		</Link>
	)
}

// The chapters of a Teil on the page of its Werk (Figma "Teil-Zeile" 37123:12712,
// issue #314), each linking to its anchor. The switch shows the subchapters.
// While they are hidden, a chapter also carries the gap mark of its subchapters,
// so that no gap goes unseen.
function Gliederung({
	teilUrl,
	outline,
	describedBy,
	defaultOpen = false,
	className,
	...props
}: GliederungProps) {
	const [open, setOpen] = React.useState(defaultOpen)
	const listId = React.useId()
	const chapters = groupByChapter(outline)
	const hasSubchapters = chapters.some(({ subchapters }) => subchapters.length > 0)

	function handleToggle() {
		setOpen(!open)
	}

	return (
		<div data-slot="gliederung" className={cn('flex flex-col gap-3', className)} {...props}>
			<ul id={listId}>
				{chapters.map(({ entry, subchapters }) => (
					<li key={entry.id}>
						<Gliederungspunkt
							teilUrl={teilUrl}
							entry={entry}
							hasGap={entry.hasGap || (!open && subchapters.some(({ hasGap }) => hasGap))}
						/>
						{subchapters.length > 0 && (
							<ul hidden={!open}>
								{subchapters.map((subchapter) => (
									<li key={subchapter.id}>
										<Gliederungspunkt
											teilUrl={teilUrl}
											entry={subchapter}
											hasGap={subchapter.hasGap}
										/>
									</li>
								))}
							</ul>
						)}
					</li>
				))}
			</ul>
			{hasSubchapters && (
				<Button
					variant="ghost"
					size="sm"
					aria-expanded={open}
					aria-controls={listId}
					aria-describedby={describedBy}
					onClick={handleToggle}
					className="-ml-2.5 h-11 self-start text-sm aria-expanded:not-hover:bg-transparent motion-reduce:transition-none md:h-7"
				>
					{t(open ? 'werk.unterpunkteAusblenden' : 'werk.unterpunkteZeigen')}
					<Icon
						iconName="chevronRight"
						data-icon="inline-end"
						className="rotate-90 group-aria-expanded/button:-rotate-90"
					/>
				</Button>
			)}
		</div>
	)
}

export { Gliederung }
