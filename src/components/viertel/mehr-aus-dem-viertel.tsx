import type * as React from 'react'

import { badgeFor, metaFor } from '@/components/bibliothek/bibliothek-eintrag-props'
import { BibliothekEintrag } from '@/components/bibliothek/eintrag'
import { PageSection } from '@/components/layout/page-section'
import { SectionTitle } from '@/components/layout/section-title'
import type {
	Aufsatz,
	BibliothekEintrag as BibliothekEintragModel,
	Dossier,
	MosaikBaustein,
} from '@/lib/content'
import { shortTitleOrTitle } from '@/lib/content'
import { t } from '@/lib/dictionary'

import type { VerweisZeile } from './verweis-zeilen'

interface MehrAusDemViertelProps extends React.ComponentProps<'nav'> {
	aufsaetze: readonly Aufsatz[]
	dossiers: readonly Dossier[]
	mosaikBausteine: readonly MosaikBaustein[]
	verweise: readonly VerweisZeile[]
}

// `nummer` plays no part in a Viertel's own list (it's the Bibliothek-Liste's
// cross-type position, bibliothek.ts), so every row gets the same placeholder
// value; badgeFor/metaFor (bibliothek-eintrag-props.ts) never read it.
function toEintraege(
	aufsaetze: readonly Aufsatz[],
	dossiers: readonly Dossier[],
	mosaikBausteine: readonly MosaikBaustein[],
): BibliothekEintragModel[] {
	return [
		...aufsaetze.map((document): BibliothekEintragModel => ({
			nummer: 0,
			kind: 'aufsatz',
			document,
		})),
		...dossiers.map((document): BibliothekEintragModel => ({
			nummer: 0,
			kind: 'dossier',
			document,
		})),
		...mosaikBausteine.map((document): BibliothekEintragModel => ({
			nummer: 0,
			kind: 'mosaikBaustein',
			document,
		})),
	]
}

// A Viertel's related Aufsätze, Dossiers and Mosaik-Bausteine, "Mehr aus dem
// Viertel" (issue #29, restyled into Bibliothek / Eintrag rows for epic #180
// issue #185, which adds Dossiers by their own `viertelId` and Mosaik-
// Bausteine by their derived one to the Aufsätze the Stadt epic already
// showed here) — every list derived by the content graph from each
// document's own Viertel reference, never listed by hand on the Viertel
// itself. After them come the districts in the Werke that link to the Viertel
// (issue #323). Left out entirely (epic #180's own "sections … left out when empty
// leave no gap" rule) when a Viertel has none of them.
function MehrAusDemViertel({
	aufsaetze,
	dossiers,
	mosaikBausteine,
	verweise,
	className,
	...props
}: MehrAusDemViertelProps) {
	const eintraege = toEintraege(aufsaetze, dossiers, mosaikBausteine)
	if (eintraege.length === 0 && verweise.length === 0) return null

	return (
		<PageSection
			render={<nav />}
			data-slot="mehr-aus-dem-viertel"
			data-pagefind-ignore=""
			aria-label={t('viertel.mehrAusDemViertelHeading')}
			className={className}
			{...props}
		>
			<SectionTitle
				tagline={t('viertel.mehrAusDemViertelHeading')}
				srOnlyTitle={t('viertel.mehrAusDemViertelHeading')}
				className="mb-10"
			/>
			<ul className="flex flex-col gap-3">
				{eintraege.map((entry) => (
					<li key={entry.document.id}>
						<BibliothekEintrag
							badge={badgeFor(entry)}
							title={shortTitleOrTitle(entry.document)}
							meta={metaFor(entry)}
							href={entry.document.url}
						/>
					</li>
				))}
				{verweise.map(({ title, meta, href }) => (
					<li key={href}>
						<BibliothekEintrag badge={t('werk.type')} title={title} meta={meta} href={href} />
					</li>
				))}
			</ul>
		</PageSection>
	)
}

export { MehrAusDemViertel }
