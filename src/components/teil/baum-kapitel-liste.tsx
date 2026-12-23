import { cn } from 'cn'
import Link from 'next/link'
import type * as React from 'react'

import type { BaumKapitel } from '@/components/teil/baum-teile'
import { baumZiel } from '@/components/teil/baum-ziel'

interface BaumKapitelListeProps extends React.ComponentProps<'ul'> {
	readonly kapitel: readonly BaumKapitel[]
	readonly teilUrl: string
	// The ID of the H2 or H3 the reader is at.
	readonly currentId?: string
	// Reports a chapter opened in this tab. One at the end of the page may already be in
	// view: then nothing scrolls, and only the click tells.
	readonly onOpen?: (id: string) => void
}

interface EintragProps {
	readonly onOpen?: (id: string) => void
	readonly id: string
	readonly title: string
	readonly teilUrl: string
	readonly isUnterkapitel?: boolean
	readonly isCurrent: boolean
}

function Eintrag({ id, title, teilUrl, isUnterkapitel = false, isCurrent, onOpen }: EintragProps) {
	function handleNavigate() {
		onOpen?.(id)
	}

	return (
		<div
			className={cn(
				'relative pl-1 before:absolute before:inset-y-0 before:left-0',
				isCurrent ? 'before:w-0.5 before:bg-primary' : 'before:w-px before:bg-border',
			)}
		>
			<Link
				href={`${teilUrl}#${id}`}
				onNavigate={handleNavigate}
				aria-current={isCurrent ? 'location' : undefined}
				className={cn(
					baumZiel,
					'block min-w-0 py-1.5 pr-2 text-sm wrap-break-word hover:text-foreground',
					isUnterkapitel ? 'pl-6 text-muted-foreground' : 'pl-2 text-foreground',
					isCurrent &&
						'bg-secondary font-medium text-secondary-foreground hover:bg-secondary hover:text-secondary-foreground',
				)}
			>
				{title}
			</Link>
		</div>
	)
}

// The chapters of a Teil in the tree (Xenia / Werk / Baum-Kapitel, Figma
// 37170:68729): every H2, and the H3 of the H2 the reader is at. Every link
// is a Next link, also within the page: Back from another Teil needs the router's
// own history entry.
function BaumKapitelListe({
	kapitel,
	teilUrl,
	currentId,
	onOpen: handleOpen,
	...props
}: BaumKapitelListeProps) {
	return (
		<ul data-slot="baum-kapitel-liste" {...props}>
			{kapitel.map(({ id, title, unterkapitel }) => {
				const isInside = id === currentId || unterkapitel.some((item) => item.id === currentId)
				return (
					<li key={id} data-slot="baum-kapitel">
						<Eintrag
							id={id}
							title={title}
							teilUrl={teilUrl}
							isCurrent={id === currentId}
							onOpen={handleOpen}
						/>
						{isInside && unterkapitel.length > 0 && (
							<ul data-slot="baum-unterkapitel">
								{unterkapitel.map((item) => (
									<li key={item.id}>
										<Eintrag
											id={item.id}
											title={item.title}
											teilUrl={teilUrl}
											isUnterkapitel
											isCurrent={item.id === currentId}
											onOpen={handleOpen}
										/>
									</li>
								))}
							</ul>
						)}
					</li>
				)
			})}
		</ul>
	)
}

export { BaumKapitelListe }
