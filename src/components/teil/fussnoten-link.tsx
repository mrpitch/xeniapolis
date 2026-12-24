'use client'

import Link from 'next/link'
import type * as React from 'react'

import { jumpWithinPage } from '@/lib/reading-place'

interface FussnotenLinkProps extends Omit<
	React.ComponentProps<typeof Link>,
	'href' | 'onNavigate'
> {
	// The ID of the footnote or of its number in the text (fussnote-ids.ts).
	zielId: string
}

// A link between a footnote in the list and its number in the text.
function FussnotenLink({ zielId, ...props }: FussnotenLinkProps) {
	const url = `#${zielId}`

	function handleNavigate(event: { preventDefault: () => void }) {
		jumpWithinPage(url, event)
	}

	return <Link data-slot="fussnoten-link" {...props} href={url} onNavigate={handleNavigate} />
}

export { FussnotenLink }
