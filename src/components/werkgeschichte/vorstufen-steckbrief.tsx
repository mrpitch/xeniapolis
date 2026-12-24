'use client'

import { cn } from 'cn'
import * as React from 'react'

import { GliederungSchalter } from '@/components/werk/gliederung-schalter'
import type { Fassung } from '@/lib/content'
import { t } from '@/lib/dictionary'

interface VorstufenSteckbriefProps extends React.ComponentProps<'div'> {
	gliederung: NonNullable<Fassung['gliederung']>
	// The ID of the Fassung's title, so that every switch on the page is described
	// by its own Fassung.
	describedBy: string
	defaultOpen?: boolean
}

// What the Werkgeschichte shows of an earlier Fassung whose text is not published
// (Figma "Xenia / Werk / Vorstufen-Steckbrief" 37135:11859, issue #321): a note
// that says so, and its outline behind a switch, or in
// view without JavaScript. Nothing in it is a link.
function VorstufenSteckbrief({
	gliederung,
	describedBy,
	defaultOpen = false,
	className,
	...props
}: VorstufenSteckbriefProps) {
	const [open, setOpen] = React.useState(defaultOpen)
	const listId = React.useId()

	function handleToggle() {
		setOpen(!open)
	}

	return (
		<div
			data-slot="vorstufen-steckbrief"
			className={cn('flex flex-col gap-3 text-sm', className)}
			{...props}
		>
			<p className="text-muted-foreground">{t('werkgeschichte.nichtVeroeffentlicht')}</p>
			<GliederungSchalter
				open={open}
				controls={listId}
				aria-describedby={describedBy}
				onClick={handleToggle}
			>
				{t(open ? 'werkgeschichte.gliederungAusblenden' : 'werkgeschichte.gliederungZeigen')}
			</GliederungSchalter>
			<ul id={listId} className={cn('space-y-3', !open && 'hidden noscript:block')}>
				{gliederung.map(({ titel, unterpunkte }, index) => (
					// Titles repeat in a manuscript, and the list never changes.
					// eslint-disable-next-line restrictions/array-index-key
					<li key={index} className="space-y-1">
						<p className="font-medium text-foreground">{titel}</p>
						{unterpunkte.length > 0 && (
							<ul className="space-y-1 pl-4 text-muted-foreground">
								{unterpunkte.map((unterpunkt, position) => (
									// eslint-disable-next-line restrictions/array-index-key
									<li key={position}>{unterpunkt}</li>
								))}
							</ul>
						)}
					</li>
				))}
			</ul>
		</div>
	)
}

export { VorstufenSteckbrief }
