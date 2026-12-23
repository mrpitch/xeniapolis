'use client'

import { cn } from 'cn'
import { useRouter } from 'next/navigation'
import type * as React from 'react'

import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select'
import { t } from '@/lib/dictionary'

interface AuswahlWerk {
	readonly id: string
	readonly title: string
	// The first Teil of the Werk: the reader goes on reading, in another Werk. The
	// page of the Werk has its own link below.
	readonly lesenUrl: string
}

interface WerkAuswahlProps extends React.ComponentProps<typeof SelectTrigger> {
	readonly werke: readonly AuswahlWerk[]
	readonly currentWerkId: string
}

// Xenia / Werk / Werk-Auswahl (Figma 37162:13547): switches to another Werk. The
// value stays the Werk of the page, which changes with the address.
//
// Only a choice from the open list counts. The primitive also takes a letter typed on
// the closed selector, and that would leave the page without a warning.
function WerkAuswahl({ werke, currentWerkId, className, ...props }: WerkAuswahlProps) {
	const router = useRouter()

	function handleWerkChange(id: string | null, { reason }: { reason: string }) {
		if (reason !== 'item-press') return
		const werk = werke.find((item) => item.id === id)
		if (werk && werk.id !== currentWerkId) router.push(werk.lesenUrl)
	}

	return (
		<Select
			items={werke.map(({ id, title }) => ({ value: id, label: title }))}
			value={currentWerkId}
			onValueChange={handleWerkChange}
		>
			<SelectTrigger
				data-slot="werk-auswahl"
				aria-label={t('leseseite.werkWechseln')}
				className={cn('w-full', className)}
				{...props}
			>
				<SelectValue />
			</SelectTrigger>
			<SelectContent>
				{werke.map(({ id, title }) => (
					<SelectItem key={id} value={id}>
						{title}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	)
}

export { type AuswahlWerk, WerkAuswahl }
