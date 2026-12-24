import type { BibliothekEintrag } from '@/lib/content'

// The Bibliothek-Liste's four tabs (issue #182): "alle" is every reader's
// default — no `typ` query value names it, since `?typ=alle` isn't one of
// the three the issue lists.
type BibliothekTyp = 'alle' | 'aufsatz' | 'dossier' | 'mosaikBaustein'

// A row's own kind, the content graph's own `BibliothekEintrag['kind']`. A
// type-only import is erased at compile time, so it pulls nothing of the
// `server-only` `@/lib/content` (ADR-0002) into the Bibliothek-Liste's one
// Client Component (bibliothek-liste-client.tsx), which only ever sees the
// already-resolved `BibliothekRow`s below.
type BibliothekEintragKind = BibliothekEintrag['kind']

// A Bibliothek-Liste row's own display shape (issue #182), computed once on
// the server (bibliothek-eintrag-props.ts's bibliothekRowFor) from an
// Aufsatz, Dossier or Mosaik-Baustein — plain data, safe to pass across the
// Client Component boundary into bibliothek-liste-client.tsx.
interface BibliothekRow {
	readonly id: string
	readonly kind: BibliothekEintragKind
	readonly nummer: number
	readonly badge: string
	readonly meta: string
	readonly title: string
	readonly text: string
	readonly umfang: string
	// The Werk an Aufsatz belongs to (ADR-0008), if it names one.
	readonly werk?: { readonly title: string; readonly href: string }
	readonly action: { readonly label: string; readonly href: string }
}

// The three real `?typ=` values (issue #182: "aufsatz|dossier|mosaik") map
// onto the row kinds above one-for-one, except Mosaik-Baustein's shorter
// query spelling.
const TYP_BY_QUERY_VALUE: Record<string, BibliothekTyp> = {
	aufsatz: 'aufsatz',
	dossier: 'dossier',
	mosaik: 'mosaikBaustein',
}

const QUERY_VALUE_BY_TYP: Record<Exclude<BibliothekTyp, 'alle'>, string> = {
	aufsatz: 'aufsatz',
	dossier: 'dossier',
	mosaikBaustein: 'mosaik',
}

// No `typ`, or a value none of the three tabs claims, is "Alle" (user story
// 5) — never a 404 or a hidden tab.
function parseBibliothekTyp(raw: string | null): BibliothekTyp {
	if (raw === null) return 'alle'
	return TYP_BY_QUERY_VALUE[raw] ?? 'alle'
}

// A tab's own address, relative to the Bibliothek-Liste's own URL — "Alle"
// has none of its own `typ`, so sharing its address is just the page itself.
function bibliothekTypHref(baseUrl: string, typ: BibliothekTyp): string {
	return typ === 'alle' ? baseUrl : `${baseUrl}?typ=${QUERY_VALUE_BY_TYP[typ]}`
}

// Whether a row of `kind` shows under the selected tab (user story 3): every
// row under "Alle", only its own kind otherwise.
function bibliothekTypMatches(typ: BibliothekTyp, kind: BibliothekEintragKind): boolean {
	return typ === 'alle' || typ === kind
}

interface BibliothekCounts {
	readonly alle: number
	readonly aufsatz: number
	readonly dossier: number
	readonly mosaikBaustein: number
}

// The counts every tab's Badge and the Seitenkopf's eyebrow follow (user
// stories 2, 9) — derived from the rows themselves, never written by hand.
function countBibliothekRows(rows: readonly BibliothekRow[]): BibliothekCounts {
	return {
		alle: rows.length,
		aufsatz: rows.filter((row) => row.kind === 'aufsatz').length,
		dossier: rows.filter((row) => row.kind === 'dossier').length,
		mosaikBaustein: rows.filter((row) => row.kind === 'mosaikBaustein').length,
	}
}

export {
	type BibliothekCounts,
	type BibliothekEintragKind,
	type BibliothekRow,
	type BibliothekTyp,
	bibliothekTypHref,
	bibliothekTypMatches,
	countBibliothekRows,
	parseBibliothekTyp,
}
