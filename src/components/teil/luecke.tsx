import type * as React from 'react'

import { Vermerk } from '@/components/teil/vermerk'
import { t } from '@/lib/dictionary'

// The mark where the manuscript of a Teil breaks off (ADR-0008), `<Luecke />` in
// a body. On a line of its own it is a note in a frame; inside a paragraph, a
// list item, a heading or a cell it is a short mark in the line. A component
// can't ask where it stands, so it holds both and CSS shows one. The sans face
// sets both apart from the original text around them, which is Literata.
function Luecke(props: Omit<React.ComponentProps<'span'>, 'children'>) {
	return (
		<span data-slot="luecke" data-pagefind-ignore {...props}>
			<Vermerk
				kennzeichnung={t('teil.vermerk.luecke')}
				className="in-[p,li,h1,h2,h3,h4,h5,h6,td,th]:hidden"
			>
				{t('teil.vermerk.textFehlt')}
			</Vermerk>
			<span className="hidden font-sans text-sm text-muted-foreground in-[p,li,h1,h2,h3,h4,h5,h6,td,th]:inline">
				{t('teil.luecke')}
			</span>
		</span>
	)
}

export { Luecke }
