import { cn } from 'cn'
import Link from 'next/link'
import type * as React from 'react'

import type { BaumUeberschrift } from '@/components/teil/baum-teile'
import { baumZiel } from '@/components/teil/baum-ziel'
import { jumpFromPlace } from '@/lib/reading-place'

interface BaumUeberschriftenListeProps extends React.ComponentProps<'ul'> {
	readonly ueberschriften: readonly BaumUeberschrift[]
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
	readonly isUnterueberschrift?: boolean
	readonly isCurrent: boolean
}

function Eintrag({
	id,
	title,
	teilUrl,
	isUnterueberschrift = false,
	isCurrent,
	onOpen,
}: EintragProps) {
	const url = `${teilUrl}#${id}`

	function handleNavigate(event: { preventDefault: () => void }) {
		jumpFromPlace(url, event)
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
				href={url}
				onNavigate={handleNavigate}
				aria-current={isCurrent ? 'location' : undefined}
				className={cn(
					baumZiel,
					'block min-w-0 py-3 pr-2 text-sm wrap-break-word hover:text-foreground lg:py-1.5',
					isUnterueberschrift ? 'pl-6 text-muted-foreground' : 'pl-2 text-foreground',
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
function BaumUeberschriftenListe({
	ueberschriften,
	teilUrl,
	currentId,
	onOpen: handleOpen,
	...props
}: BaumUeberschriftenListeProps) {
	return (
		<ul data-slot="baum-ueberschriften-liste" {...props}>
			{ueberschriften.map(({ id, title, unterueberschriften }) => {
				const isInside =
					id === currentId || unterueberschriften.some((item) => item.id === currentId)
				return (
					<li key={id} data-slot="baum-ueberschrift">
						<Eintrag
							id={id}
							title={title}
							teilUrl={teilUrl}
							isCurrent={id === currentId}
							onOpen={handleOpen}
						/>
						{isInside && unterueberschriften.length > 0 && (
							<ul data-slot="baum-unterueberschriften">
								{unterueberschriften.map((item) => (
									<li key={item.id}>
										<Eintrag
											id={item.id}
											title={item.title}
											teilUrl={teilUrl}
											isUnterueberschrift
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

export { BaumUeberschriftenListe }
