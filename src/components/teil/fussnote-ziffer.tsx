'use client'

import type * as React from 'react'

import { fussnoteId } from '@/components/teil/fussnote-ids'
import { FussnotenLink } from '@/components/teil/fussnoten-link'
import {
	Popover,
	PopoverContent,
	PopoverDescription,
	PopoverTitle,
	PopoverTrigger,
} from '@/components/ui/popover'
import { t } from '@/lib/dictionary'
import { useIsWide } from '@/lib/hooks/use-is-wide'

interface FussnoteZifferProps {
	nummer: number
	// The text of the footnote.
	children: React.ReactNode
}

// CSS writes the digit: as text it would be part of a heading's title in the search
// index ("Das Tor1"), which takes no notice of data-pagefind-ignore there.
// It is small, so a square of 24px around it takes the click and the focus ring. The
// colour of the place just jumped back to keeps to the digit: the square would cover
// the letters next to it.
const ziffer =
	'relative cursor-pointer rounded-sm px-0.5 group-target/fussnote:bg-secondary before:content-[attr(data-nummer)] text-primary no-underline! outline-none after:absolute after:top-1/2 after:left-1/2 after:size-6 after:-translate-1/2 after:rounded-sm hover:underline! focus-visible:after:ring-2 focus-visible:after:ring-ring'

// Xenia / Werk / Fußnote / Ziffer and Popover (Figma 37121:10533, 37121:10534): from
// `lg` the number opens the footnote in place. Below that, and without JavaScript, it
// is a link to the footnote in the list at the end. The button is a span, because a
// line could break between a word and a real button.
function FussnoteZiffer({ nummer, children }: FussnoteZifferProps) {
	const isWide = useIsWide()
	const label = t('teil.fussnote.titel', { nummer })

	if (!isWide) {
		return (
			<FussnotenLink
				data-slot="fussnote-ziffer"
				zielId={fussnoteId(nummer)}
				aria-label={label}
				data-nummer={nummer}
				className={ziffer}
			/>
		)
	}

	return (
		<Popover>
			<PopoverTrigger
				data-slot="fussnote-ziffer"
				nativeButton={false}
				render={<span />}
				aria-label={label}
				data-nummer={nummer}
				className={ziffer}
			/>
			<PopoverContent
				align="start"
				alignOffset={-12}
				sideOffset={8}
				className="flex max-h-(--available-height) w-80 flex-col gap-2 overflow-y-auto p-4 text-sm wrap-break-word"
			>
				<PopoverTitle render={<p />} className="font-medium text-muted-foreground">
					{label}
				</PopoverTitle>
				<PopoverDescription className="leading-relaxed [&_a]:text-primary [&_a]:underline">
					{children}
				</PopoverDescription>
			</PopoverContent>
		</Popover>
	)
}

export { FussnoteZiffer }
