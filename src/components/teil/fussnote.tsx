import { cn } from 'cn'
import type * as React from 'react'

import { fussnoteZifferId } from '@/components/teil/fussnote-ids'
import { FussnoteZiffer } from '@/components/teil/fussnote-ziffer'

interface FussnoteProps extends Omit<React.ComponentProps<'sup'>, 'id'> {
	// Its position in the Teil, from fussnotenOf. A body never writes it.
	nummer?: number
}

// A footnote of the manuscript, written in a body where its number stands:
// `Text<Fussnote>Die Fußnote.</Fussnote>`. Here only the number shows; the text
// opens in a popover or stands in the FussnotenListe.
function Fussnote({ nummer, className, children, ...props }: FussnoteProps) {
	if (nummer === undefined) throw new Error('A <Fussnote> needs the list of a Teil (fussnotenOf)')

	return (
		<sup
			id={fussnoteZifferId(nummer)}
			data-slot="fussnote"
			data-pagefind-ignore
			className={cn('group/fussnote font-normal not-italic', className)}
			{...props}
		>
			<FussnoteZiffer nummer={nummer}>{children}</FussnoteZiffer>
		</sup>
	)
}

export { Fussnote }
