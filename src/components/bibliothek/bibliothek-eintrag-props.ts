import type { BibliothekEintrag, Werk } from '@/lib/content'
import { shortTitleOrTitle } from '@/lib/content'
import { pluralForm, t } from '@/lib/dictionary'

import type { BibliothekRow } from './bibliothek-typ'

// A Bibliothek-Liste row's own Umfang line for a Mosaik-Baustein (issue
// #182): unlike the Dossier's computed `umfang` and the Aufsatz's reading
// time, nothing in the content model carries a length for a Mosaik-Baustein
// yet, so its Abschnitt count stands in, the same count its left rail would
// show on its own detail page.
function umfangMosaikBaustein(n: number): string {
	return pluralForm(n) === 'one'
		? t('bibliothek.liste.umfangMosaikBaustein.one', { n })
		: t('bibliothek.liste.umfangMosaikBaustein.other', { n })
}

// The type Badge each kind shows (user story 6): an Aufsatz's is the fixed
// "Aufsatz" label every other Aufsatz card already uses; a Dossier's is its
// own open `typ` field (e.g. "Ausstellung"); a Mosaik-Baustein's is the fixed
// "Mosaik-Baustein" label, since it carries no `typ` of its own. Exported for
// a Viertel's own "Mehr aus dem Viertel" (epic #180 issue #185), the second
// caller of this per-kind switch — reused instead of repeated a third time.
function badgeFor(entry: BibliothekEintrag): string {
	switch (entry.kind) {
		case 'aufsatz':
			return t('aufsatz.type')
		case 'dossier':
			return entry.document.typ
		case 'mosaikBaustein':
			return t('bibliothek.liste.badge.mosaikBaustein')
	}
}

// The meta line each kind shows: an Aufsatz's own year (when set) and
// reading time, a Dossier's `zeitraum` and a Mosaik-Baustein's `quelle` — the
// one free-standing, display-only field each already carries. Exported for
// the same reason as `badgeFor` above.
function metaFor(entry: BibliothekEintrag): string {
	switch (entry.kind) {
		case 'aufsatz': {
			const { jahr, readingTimeMinutes: n } = entry.document
			return jahr === undefined
				? t('bibliothek.liste.metaAufsatzOhneJahr', { n })
				: t('bibliothek.liste.metaAufsatz', { jahr, n })
		}
		case 'dossier':
			return entry.document.zeitraum
		case 'mosaikBaustein':
			return entry.document.quelle
	}
}

// The "Umfang" line each kind shows (user story 6): an Aufsatz's own reading
// time, a Dossier's already-computed `umfang` (dossier.ts), a
// Mosaik-Baustein's Abschnitt count.
function umfangFor(entry: BibliothekEintrag): string {
	switch (entry.kind) {
		case 'aufsatz':
			return t('aufsatz.readingTime', { n: entry.document.readingTimeMinutes })
		case 'dossier':
			return entry.document.umfang
		case 'mosaikBaustein':
			return umfangMosaikBaustein(entry.document.abschnittIds.length)
	}
}

function actionLabelFor(entry: BibliothekEintrag): string {
	switch (entry.kind) {
		case 'aufsatz':
			return t('bibliothek.liste.action.aufsatz')
		case 'dossier':
			return t('bibliothek.liste.action.dossier')
		case 'mosaikBaustein':
			return t('bibliothek.liste.action.mosaikBaustein')
	}
}

// A Bibliothek-Liste row's plain display data (issue #182), computed once on
// the server from an Aufsatz, Dossier or Mosaik-Baustein: the shared shape
// every one of the three kinds gets mapped onto, so neither BibliothekInhalt
// nor its Client Component ever switches on `kind` against a real document,
// or imports the `server-only` content graph at all (bibliothek-typ.ts).
// `werk` is the one an Aufsatz names, looked up by the caller.
function bibliothekRowFor(entry: BibliothekEintrag, werk?: Werk): BibliothekRow {
	return {
		id: entry.document.id,
		kind: entry.kind,
		nummer: entry.nummer,
		badge: badgeFor(entry),
		meta: metaFor(entry),
		title: shortTitleOrTitle(entry.document),
		text: entry.document.description,
		umfang: umfangFor(entry),
		werk: werk && { title: werk.title, href: werk.url },
		action: { label: actionLabelFor(entry), href: entry.document.url },
	}
}

export { badgeFor, bibliothekRowFor, metaFor }
