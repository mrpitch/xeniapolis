import Link from 'next/link'
import type * as React from 'react'

import { Tagline } from '@/components/pro-blocks/landing-page/tagline'
import { Item, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item'
import { formatWoerter } from '@/components/werk/umfang'
import type { Aufsatz } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { formatReadingTime } from '@/lib/utils/format-reading-time'

interface BegleittexteProps extends React.ComponentProps<'section'> {
	aufsaetze: readonly Aufsatz[]
}

// "19. Oktober 1995 · 1.495 Wörter · 8 Min."
function formatMeta({ stand, jahr, wordCount, readingTimeMinutes }: Aufsatz): string {
	const laenge = {
		woerter: formatWoerter(wordCount),
		lesezeit: formatReadingTime(readingTimeMinutes),
	}
	const datum = stand ?? jahr
	return datum === undefined
		? t('werk.begleittexte.meta', laenge)
		: t('werk.begleittexte.metaMitStand', { ...laenge, stand: datum })
}

// The Aufsätze related to a Werk, at the end of its page (Figma 37140:23984,
// issue #322): one card each, two in a row from md on. Nothing without one.
function Begleittexte({ aufsaetze, ...props }: BegleittexteProps) {
	if (aufsaetze.length === 0) return null

	return (
		<section data-slot="begleittexte" data-pagefind-ignore="" {...props}>
			{/* eslint-disable-next-line jsx-a11y/heading-has-content */}
			<Tagline render={<h2 />}>{t('werk.begleittexte')}</Tagline>
			<ul className="mt-3 grid gap-3 md:grid-cols-2">
				{aufsaetze.map((aufsatz) => (
					<li key={aufsatz.id}>
						<Item
							render={<Link href={aufsatz.url} />}
							variant="outline"
							className="h-full items-start"
						>
							<ItemContent>
								<ItemTitle className="line-clamp-none">{aufsatz.title}</ItemTitle>
								<ItemDescription>{formatMeta(aufsatz)}</ItemDescription>
							</ItemContent>
						</Item>
					</li>
				))}
			</ul>
		</section>
	)
}

export { Begleittexte }
