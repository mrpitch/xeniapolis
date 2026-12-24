import Link from 'next/link'
import type * as React from 'react'

import { BibliothekEintrag as BibliothekEintragItem } from '@/components/bibliothek/eintrag'
import { PageSection } from '@/components/layout/page-section'
import { SectionTitle } from '@/components/layout/section-title'
import { buttonVariants } from '@/components/ui/button'
import type { BibliothekEintrag, Viertel, Werk } from '@/lib/content'
import { shortTitleOrTitle } from '@/lib/content'
import type { DictionaryKey } from '@/lib/dictionary'
import { pluralForm, t } from '@/lib/dictionary'
import { formatTwoDigits } from '@/lib/utils/format-two-digits'

interface StartBibliothekProps extends React.ComponentProps<'div'> {
	entries: readonly BibliothekEintrag[]
	viertelById: ReadonlyMap<string, Viertel>
	werkById: ReadonlyMap<string, Werk>
	bibliothekUrl: string | undefined
	aufsaetzeCount: number
	mosaikBausteineCount: number
}

// The type Badge each kind shows here (Figma 36579:10386): an Aufsatz's is
// the fixed "Aufsatz" label every other Aufsatz card uses, a Dossier's its
// own open `typ` field, a Mosaik-Baustein's the short "Baustein" — unlike the
// full "Mosaik-Baustein" badgeFor (bibliothek-eintrag-props.ts) gives the
// Bibliothek-Liste and "Mehr aus dem Viertel", this row has no room for it
// (confirmed at all four breakpoints, not a clipped label).
function badgeFor(entry: BibliothekEintrag): string {
	switch (entry.kind) {
		case 'aufsatz':
			return t('aufsatz.type')
		case 'dossier':
			return entry.document.typ
		case 'mosaikBaustein':
			return t('start.bibliothek.badgeMosaikBaustein')
	}
}

// The meta line each row shows: its Viertel's number, plus the Aufsatz's own
// year when it has one (Figma: "Viertel 04 · 1996", "Viertel 03 · 1995",
// "Viertel 07") — ties every entry back to the Stadtplan section above it,
// unlike the Bibliothek-Liste's own metaFor (zeitraum/quelle/jahr+reading
// time), which this Startseite section doesn't reuse. A Dossier may
// set no Viertel at all; its own `zeitraum` stands in then, since nothing else
// here names it. An Aufsatz without one shows the title of its Werk.
function metaFor(
	entry: BibliothekEintrag,
	viertelById: ReadonlyMap<string, Viertel>,
	werkById: ReadonlyMap<string, Werk>,
): string {
	const viertelId = entry.document.viertelId
	const viertel = viertelId ? viertelById.get(viertelId) : undefined
	if (!viertel) {
		if (entry.kind === 'dossier') return entry.document.zeitraum
		if (entry.kind !== 'aufsatz') return ''
		const { werkId, jahr } = entry.document
		const werk = (werkId && werkById.get(werkId)?.title) || ''
		return jahr === undefined ? werk : t('start.bibliothek.metaWerkMitJahr', { werk, jahr })
	}
	const number = formatTwoDigits(viertel.number)
	if (entry.kind === 'aufsatz' && entry.document.jahr !== undefined) {
		return t('start.bibliothek.metaViertelMitJahr', { number, jahr: entry.document.jahr })
	}
	return t('start.bibliothek.metaViertel', { number })
}

function countLabel(n: number, oneKey: DictionaryKey, otherKey: DictionaryKey): string {
	return t(pluralForm(n) === 'one' ? oneKey : otherKey, { n })
}

// The Startseite's "Aus der Bibliothek" section (issue #192, epic #180's own
// leftover of the Startseite epic #128): up to three Bibliothek / Eintrag
// rows (issue #181) for `seite.bibliothekIds`' resolution, and the head link
// "n Aufsätze · n Mosaik-Bausteine →" to `/wissensstadt/bibliothek`, both counts the
// published content's own (never the three referenced here). Left out
// entirely when `bibliothekIds` is empty or unset, the same "no gap" rule
// `MehrAusDemViertel` follows for a Viertel with nothing to show.
function StartBibliothek({
	entries,
	viertelById,
	werkById,
	bibliothekUrl,
	aufsaetzeCount,
	mosaikBausteineCount,
	className,
	...props
}: StartBibliothekProps) {
	if (entries.length === 0) return null

	const tagline = t('start.bibliothek.tagline')
	const cta = t('start.bibliothek.cta', {
		aufsaetze: countLabel(
			aufsaetzeCount,
			'start.bibliothek.aufsaetzeCount.one',
			'start.bibliothek.aufsaetzeCount.other',
		),
		mosaikBausteine: countLabel(
			mosaikBausteineCount,
			'start.bibliothek.mosaikBausteineCount.one',
			'start.bibliothek.mosaikBausteineCount.other',
		),
	})

	return (
		<PageSection data-slot="start-bibliothek-section" className={className} {...props}>
			<div className="mb-10 flex flex-wrap items-end justify-between gap-4">
				<SectionTitle tagline={tagline} />
				{bibliothekUrl && (
					<Link href={bibliothekUrl} className={buttonVariants({ variant: 'link', size: 'sm' })}>
						{cta}
					</Link>
				)}
			</div>
			{/* The same tagline doubles as the section's own accessible heading.
			    Not folded into SectionTitle's own srOnlyTitle (issue #247): that
			    would nest this heading before the CTA link above instead of
			    after it, reordering it for assistive tech. */}
			<h2 className="sr-only">{tagline}</h2>
			<ul className="flex flex-col gap-3">
				{entries.map((entry) => (
					<li key={entry.document.id}>
						<BibliothekEintragItem
							badge={badgeFor(entry)}
							title={shortTitleOrTitle(entry.document)}
							meta={metaFor(entry, viertelById, werkById)}
							href={entry.document.url}
						/>
					</li>
				))}
			</ul>
		</PageSection>
	)
}

export { StartBibliothek }
