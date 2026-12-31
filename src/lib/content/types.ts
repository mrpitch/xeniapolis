import type { Strang } from './locations'
import type { Scene } from './scene'
import type {
	FassungFrontmatter,
	TeilRolle,
	TeilZustand,
	ViertelSteckbrief,
	WerkZaehlung,
	ZentrumSteckbrief,
	Zitat,
} from './schemas'
import type { OutlineEintrag, TocEintrag } from './toc'

export type { Scene, SceneNode, SceneText } from './scene'
export type {
	Site,
	TeilRolle,
	TeilZustand,
	ViertelSteckbrief,
	WerkZaehlung,
	ZentrumSteckbrief,
	Zitat,
} from './schemas'
export type { OutlineEintrag, TocEintrag } from './toc'

// Every content type (glossary), named as the discriminant `kind` carries it
// through resolveUrl, getLocalizedDocuments and the document index.
export type ContentKind =
	| 'seite'
	| 'viertel'
	| 'zentrum'
	| 'aufsatz'
	| 'kapitel'
	| 'abschnitt'
	| 'thema'
	| 'rundgang'
	| 'station'
	| 'dossier'
	| 'dossierEintrag'
	| 'mosaikBaustein'
	| 'ereignis'
	| 'person'
	| 'werk'
	| 'teil'
	| 'schaubild'
	| 'schaubildUebersicht'

// The types whose documents are MDX files. A Schaubild is a scene (scene.ts), and the
// overview of a Werk's Schaubilder has no file (schaubild-uebersicht.ts).
export type MdxKind = Exclude<ContentKind, 'schaubild' | 'schaubildUebersicht'>

// What every resolved document carries, whatever its type. `url` follows the
// type's URL rule (ADR-0003); `draft` is only ever true in a development
// graph, since a production graph exposes no Draft.
export interface PageDocument {
	readonly id: string
	readonly url: string
	readonly title: string
	readonly description: string
	readonly shortTitle?: string
	readonly draft: boolean
}

// A document with a text of its own, from its MDX file.
export interface BaseDocument extends PageDocument {
	readonly body: string
}

// `tagline`, `heading`, `intro` and `zitat` (issue #129, epic #128) are the
// Startseite's own Hero copy and testimonial — optional on every Seite
// (schemas.ts), since the schema can't tell one Seite from another by its
// frontmatter alone. Only the Startseite reads `heading`, `intro` and
// `zitat`; the Sitemap Seite's own Seitenkopf (issue #136) reads `tagline`
// too, as its kicker.
// A Chronik-Eintrag (glossary, issue #190): one Projekt or Presse milestone
// of the Chronik Seite's own `eintraege`, embedded rather than a document of
// its own. `dossierId` is its own optional reference to the Dossier that
// tells it in full, checked against the actual Dossier while the graph is
// built — the raw ID stays here unresolved, the same way a Thema's
// `kapitelId` does, since no page reads it yet.
export interface ChronikEintrag {
	readonly jahr: number
	readonly typ: string
	readonly meta: string
	readonly titel: string
	readonly text: string
	readonly dossierId?: string
}

// What the Landingpage says about a Strang: a sentence and the label of its link.
export interface StrangText {
	readonly text: string
	readonly link: string
}

export interface Seite extends BaseDocument {
	readonly tagline?: string
	readonly heading?: string
	readonly intro?: string
	readonly zitat?: Zitat
	// `eintraege` (issue #190) is the Chronik Seite's own field; every other
	// Seite simply has none, the same split `tagline`/`heading`/`intro`/`zitat`
	// make for the Startseite.
	readonly eintraege?: readonly ChronikEintrag[]
	// `bibliothekIds` (issue #192) is the Startseite's own "Aus der
	// Bibliothek" section field, raw; `bibliothek` its resolution (graph.ts's
	// `resolveStartBibliothekIds`) — the same raw-ID/resolved split a
	// Viertel's `hinweisId`/`hinweis` makes, undefined on every other Seite.
	readonly bibliothekIds?: readonly string[]
	readonly bibliothek?: readonly BibliothekEintrag[]
	// The Einstieg's own note on the author of the Werke (issue #313), its
	// reference checked while the graph is built (person.ts).
	readonly zurPerson?: { readonly personId: string; readonly text: string }
	// The Landingpage's own sentence and link label per Strang (issue #328),
	// complete for the Stränge it shows (landingpage.ts).
	readonly strangTexte?: Readonly<Partial<Record<Strang, StrangText>>>
}

// A Hinweis (issue #93): a Viertel's optional link to a document of any
// type, resolved to that document's Short title and URL, the same shape a
// resolved Menu entry gets.
export interface Hinweis {
	readonly shortTitle: string
	readonly url: string
}

// A Viertel with its number assigned (viertel.ts). `hinweisId` is the raw
// reference, `hinweis` its resolution (viertel.ts's resolveHinweise) —
// undefined when the Viertel sets no Hinweis. `kind` (issue #140) is the
// discriminant that lets `Ort` (below) narrow by a plain `===` comparison,
// since Zentrum's shape is otherwise a structural subset of Viertel's.
export interface Viertel extends BaseDocument {
	readonly kind: 'viertel'
	readonly leitsatz: string
	readonly steckbrief: ViertelSteckbrief
	readonly untertitel?: string
	readonly hinweisId?: string
	readonly hinweis?: Hinweis
	readonly number: number
}

// The Zentrum: its own type, not a Viertel, with no number. `steckbrief`
// (issue #237) is optional for the same reason `zentrumFrontmatterSchema`
// leaves it optional — only the one real Zentrum document sets it.
export interface Zentrum extends BaseDocument {
	readonly kind: 'zentrum'
	readonly steckbrief?: ZentrumSteckbrief
}

// Wherever a Station can stand (glossary: Ort): a Viertel or the Zentrum.
// Named once here instead of writing out the union at every call site. Its
// `kind` discriminant narrows it the same way a same-named comparison would
// (Viertel.kind, above); `graph.getOrt` resolves one by id (issue #140).
export type Ort = Viertel | Zentrum

// An Aufsatz (issue #29) with its Viertel and Werk references checked — at
// least one of the two is set (ADR-0008) — its length in words and its reading
// time computed (aufsatz.ts) and its "Inhalt" table of contents extracted
// from the body's own H2 headings (toc.ts, issue #183) — empty when the body
// sets none, never written in frontmatter either. `autor`, `jahr`, `stand`
// and `originalUrl` (issue #190) are its own optional, free-standing fields;
// `englischeFassungId` is its own optional reference to its English version,
// another Aufsatz, checked the same way `viertelId` is.
export interface Aufsatz extends BaseDocument {
	readonly viertelId?: string
	readonly werkId?: string
	readonly autor?: string
	readonly jahr?: number
	readonly stand?: string
	readonly wordCount: number
	readonly originalUrl?: string
	readonly englischeFassungId?: string
	readonly readingTimeMinutes: number
	readonly toc: readonly TocEintrag[]
}

// A Dossier-Eintrag (glossary, issue #230) belongs to its Dossier by folder
// location, with its own page, body, position and number derived from the
// Dossier's own order (dossier-eintrag.ts) — replacing the old inline,
// page-less `DossierInhaltEintrag` item. `quelle` and `minuten` are its own
// optional, free-standing fields, carried over unchanged.
export interface DossierEintrag extends BaseDocument {
	readonly typ: string
	readonly quelle?: string
	readonly minuten?: number
	readonly dossierId: string
	readonly number: number
}

// A Dossier (glossary, issue #190) with its optional Ereignis and Viertel
// references checked and its Umfang line computed from its own, resolved
// Dossier-Einträge (dossier.ts, issue #230): `inhalt` is their published
// list, never frontmatter; `umfang` is a display string ("6 Originalseiten ·
// 2 Presseartikel · ca. 20 Min."), also never written in frontmatter.
// `number` is its 1-based position in wissensstadt/bibliothek/dossiers/meta.json when
// editors set one, or the loader's own read order otherwise (dossier.ts,
// issue #184) — never written in frontmatter either, the same rule as a
// Viertel's number.
export interface Dossier extends BaseDocument {
	readonly typ: string
	readonly zeitraum: string
	readonly inhalt: readonly DossierEintrag[]
	readonly zitate?: readonly string[]
	readonly ereignisId?: string
	readonly viertelId?: string
	readonly originalUrl?: string
	readonly umfang: string
	readonly number: number
}

// A Mosaik-Baustein (glossary, issue #190) with its Abschnitt references
// checked and its label and Viertel derived from them (mosaik-baustein.ts),
// from its first named Abschnitt's own Kapitel and Viertel — neither written
// in frontmatter. `quelle` is its own free-standing source label. `number`
// (issue #185) is its 1-based position in wissensstadt/bibliothek/mosaik-bausteine/meta.json
// when editors set one, or the loader's own read order otherwise
// (mosaik-baustein.ts), the same optional-order rule a Dossier's own
// `number` follows — never written in frontmatter either.
export interface MosaikBaustein extends BaseDocument {
	readonly abschnittIds: readonly string[]
	readonly quelle: string
	readonly label: string
	readonly viertelId: string
	readonly number: number
}

// One row of the Bibliothek-Liste (`/wissensstadt/bibliothek`, issue #182): an Aufsatz,
// Dossier or Mosaik-Baustein tagged by `kind` for a caller to narrow on, with
// its `nummer` — its 1-based position across all three kinds together, in
// wissensstadt/bibliothek/meta.json order (bibliothek.ts's orderBibliothekEintraege),
// gaps a Draft neighbour leaves collapsed once only published documents
// remain, the same numbering rule Viertel's own wissensstadt/stadt/meta.json order uses.
export type BibliothekEintrag =
	| { readonly nummer: number; readonly kind: 'aufsatz'; readonly document: Aufsatz }
	| { readonly nummer: number; readonly kind: 'dossier'; readonly document: Dossier }
	| { readonly nummer: number; readonly kind: 'mosaikBaustein'; readonly document: MosaikBaustein }

// An Ereignis (glossary, issue #190): a dated milestone with its own page,
// `jahr` the one field the Chronik's merged timeline sorts by (chronik.ts).
// `typ`, `zeitraum` and `ort` are its Steckbrief's required facts;
// `veranstalter`, `anlass` and `originalUrl` are optional, free-standing
// fields; `themaId` is its own optional Thema reference, checked against the
// actual Thema the same way a Rundgang's is.
export interface Ereignis extends BaseDocument {
	readonly jahr: number
	readonly typ: string
	readonly zeitraum: string
	readonly ort: string
	readonly veranstalter?: string
	readonly anlass?: string
	readonly themaId?: string
	readonly originalUrl?: string
}

// A Person (glossary): someone who worked on the project, with their own page
// under `/wissensstadt/mitwirkende/{slug}`. `gruppe` splits the credits page into the Team
// and the Partner; `aufgabe` is their task, shown beside the name there.
export type PersonGruppe = 'team' | 'partner'

export interface Person extends BaseDocument {
	readonly gruppe: PersonGruppe
	readonly aufgabe: string
}

// A Chronik timeline item's optional button (issue #187): an Ausstellung
// item's own Ereignis page ("ereignis"), or the Dossier a Chronik-Eintrag's
// `dossierId` resolves to ("dossier") — the two cases the Chronik's
// "Meilensteine" section (epic #180's Implementation Decisions) draws a
// button for. `kind` carries only which page it opens, not the button's own
// label, left to the component that renders it (dictionary strings don't
// belong in the content layer).
export interface ChronikTimelineAction {
	readonly kind: 'ereignis' | 'dossier'
	readonly href: string
}

// One item of the Chronik's merged timeline (issue #190, chronik.ts; fields
// beyond `jahr` added by issue #187 for the Zeitleisten-Eintrag): every
// Ereignis and every Chronik-Eintrag of the Chronik Seite's own `eintraege`,
// together in `jahr` order. An Ereignis's own title, `zeitraum` + `ort` and
// `description` fill `title`, `meta` and `text`; a Chronik-Eintrag's own
// `titel`, `meta` and `text` fill them directly. `action` is set for an
// Ausstellung item (always, its own Ereignis page) and for a Chronik-Eintrag
// only when its `dossierId` resolves.
export interface ChronikTimelineItem {
	readonly jahr: number
	readonly typ: string
	readonly meta: string
	readonly title: string
	readonly text: string
	readonly action?: ChronikTimelineAction
}

// A Kapitel (issue #30) with its number and URL derived from its Viertel
// (kapitel.ts). `untertitel` (issue #93) is its own optional subtitle.
export interface Kapitel extends BaseDocument {
	readonly viertelId: string
	readonly untertitel?: string
	readonly number: number
}

// An Abschnitt (issue #30) with its position, number, URL and reading time
// derived from its Kapitel (abschnitt.ts). `kapitelId` is its folder's ID.
// `leitsatz` and `jahr` (issue #93) are its own optional pull-quote and the
// year of the original Xenia text.
export interface Abschnitt extends BaseDocument {
	readonly kapitelId: string
	readonly leitsatz?: string
	readonly jahr?: number
	readonly position: number
	readonly number: string
	readonly readingTimeMinutes: number
}

// A Themen-Ort's further Aufsatz (issue #124: `weiterfuehrendIds`): label and
// description come from the target Aufsatz, the URL from its own URL rule
// (ADR-0003) — neither restated in frontmatter.
export interface Weiterfuehrend {
	readonly label: string
	readonly description: string
	readonly url: string
}

// A Thema (issue #31): the Leitthema (no `kapitelId`) or a Themen-Ort, whose
// `kapitelId` names the one Kapitel it branches off from. `leitsatz` (issue
// #124) is any Thema's own optional hero quote; `zitat` is the Leitthema's
// own pull-quote in the shared Zitat shape. `weiterfuehrendIds` is a
// Themen-Ort's own optional list of further Aufsätze, `weiterfuehrend` its
// resolution (thema.ts) — undefined when the Thema sets no list. `teaser`
// (issue #149) is any Thema's own optional, translatable one-line lead,
// shown on its Thema-Kachel and Thema-Karte. A Themen-Ort's Viertel and
// branch Kapitel (its number included) are never stored here:
// `graph.getKapitel(kapitelId)` and, from that Kapitel's own `viertelId`,
// `graph.getViertel` already derive both.
export interface Thema extends BaseDocument {
	readonly kapitelId?: string
	readonly leitsatz?: string
	readonly zitat?: Zitat
	readonly weiterfuehrendIds?: readonly string[]
	readonly weiterfuehrend?: readonly Weiterfuehrend[]
	readonly teaser?: string
}

// A Themen-Ort: a Thema that names its branch Kapitel.
export type ThemenOrt = Thema & { readonly kapitelId: string }

// A Rundgang (issue #32, #116) with its Stationen count and duration derived
// (rundgang.ts). `leitsatz` and `kennzeichen` are its own optional pull-quote
// and badge text; `themaId` optionally names the Thema it tells (checked
// against the actual Thema by references.ts, not here — a published Rundgang
// naming a missing or Draft Thema fails). `number` is its 1-based position in
// wissensstadt/rundgaenge/meta.json, never written in frontmatter. `routeOrte` (issue
// #131) is the Ort of each Stationen that stands at one, in Station order —
// a Station standing at none contributes nothing, so a Rundgang whose
// Stationen stand at no Ort at all is an empty list, not a gap-filled one.
export interface Rundgang extends BaseDocument {
	readonly leitsatz?: string
	readonly kennzeichen?: string
	readonly themaId?: string
	readonly number: number
	readonly stationenCount: number
	readonly durationMinutes: number
	readonly routeOrte: readonly string[]
}

// A Station (issue #32, #116): `ortId` is the Viertel or Zentrum it stands
// at — optional, since some Stationen stand at none (glossary) — `lage` its
// own optional location note, `rundgangId` its folder's ID; number, URL and
// reading time are derived (station.ts). `lastNumber` is the last Station's
// own number in the same Rundgang ("Station n von N"); `remainingMinutes`
// sums this Station's and every following Station's reading time.
export interface Station extends BaseDocument {
	readonly ortId?: string
	readonly lage?: string
	readonly rundgangId: string
	readonly number: number
	readonly lastNumber: number
	readonly readingTimeMinutes: number
	readonly remainingMinutes: number
}

// A Werk (ADR-0008): a book of the Atelier. `gapCount` is the sum of its
// published Teile's. Where its texts stand is written at the schema (schemas.ts).
export interface Werk extends BaseDocument {
	readonly zaehlung: WerkZaehlung
	readonly untertitel: string
	readonly autor: string
	readonly entstehung: string
	readonly jahre: string
	readonly stand: string
	readonly gapCount: number
}

// One version of a Werk in the timeline of the Werkgeschichte (werkgeschichte.ts).
// `anchor` is set on the first Fassung of each Werk only: the Werk's place there.
export interface Fassung extends Omit<FassungFrontmatter, 'werkId'> {
	readonly werk: Werk
	readonly jahr: number
	readonly anchor?: string
}

// What is computed from a Teil's text (teil-text.ts): its length in words, the
// reading time, its H2 and H3 with their anchors, whether a gap is marked before
// the first of them, and the number of gaps marked in it.
export interface TeilText {
	readonly wordCount: number
	readonly readingTimeMinutes: number
	readonly outline: readonly OutlineEintrag[]
	readonly hasOpeningGap: boolean
	readonly gapCount: number
}

// A Teil (ADR-0008): one part of a Werk on one page. `werkId` is its folder's
// ID. `number` is written in the Werk's style ("2", "II") and undefined for a
// Prolog and an Anhang. `vermerk` is the note under its title on the Werk's page,
// `stand` the date of its text, as display text.
export interface Teil extends BaseDocument, TeilText {
	readonly rolle: TeilRolle
	readonly zustand: TeilZustand
	readonly vermerk?: string
	readonly stand?: string
	readonly werkId: string
	readonly number?: string
}

// A district in the text of a Teil that links to its Viertel (viertel-verweis.ts):
// the Viertel's way back to it. `ueberschrift` is the heading the link stands under.
export interface ViertelVerweis {
	readonly viertelId: string
	readonly teil: Teil
	readonly ueberschrift: TocEintrag
}

// The place in the Werk a Schaubild belongs to: the nearest H2 or H3 above its
// Abbildung, or the Teil itself when there is none. That of a Blickpunkt is a sentence: the
// heading is the nearest above it, and `url` ends in a text fragment if there are words that find it (stelle.ts).
export interface SchaubildStelle {
	readonly title?: string
	// The ID of that heading.
	readonly anchor?: string
	readonly url: string
}

// A part of a sheet, in its pixels.
export interface SheetBox {
	readonly x: number
	readonly y: number
	readonly width: number
	readonly height: number
}

// One part of a Schaubild that its Lesegang leads to (issue #368, lesegang.ts). `title` and
// `lesehilfe` are written for the site; `saetze` are the author's sentences, word for word,
// one entry per paragraph, with a GAP_MARK where the manuscript has a gap; `suchworte` are the words
// that find the first of them on the page of its Teil (without it, none do), and `stelle` leads there. The others say what
// the drawing does: the IDs of the nodes that are drawn (without it, all) and that stand out
// (without it, none steps back), the part the view frames (without it, the whole sheet) and
// where the mark sits.
export interface Blickpunkt {
	readonly title: string
	readonly lesehilfe: string
	readonly saetze: readonly string[]
	readonly suchworte?: string
	readonly stelle: SchaubildStelle
	readonly drawn?: readonly string[]
	readonly emphasised?: readonly string[]
	readonly framed?: SheetBox
	readonly mark?: Pick<SheetBox, 'x' | 'y'>
}

// The guided reading of a Schaubild (glossary): how to read the picture, written for the site,
// and its Blickpunkte in the order of the text.
export interface Lesegang {
	readonly introduction: string
	readonly blickpunkte: readonly Blickpunkt[]
}

// A diagram of a Werk on a page of its own (issue #359, schaubild.ts). `title` and
// `description` are the caption of its Abbildung and what its picture shows; a
// Schaubild without an Abbildung has them from the group of the one it lies in,
// `gruppeId`, and has neither Teil nor place. `enthaelt` are the Schaubilder that lie in it,
// in the order of its group. `abbildung.position` counts every `<Abbildung>` of the Teil from 0, and
// `abbildung.bildUrl` is the address of its picture.
export interface Schaubild extends PageDocument {
	readonly werkId: string
	readonly teilId?: string
	readonly abbildung?: {
		readonly anchor: string
		readonly position: number
		readonly bildUrl: string
	}
	readonly gruppeId?: string
	readonly enthaelt: readonly string[]
	readonly stelle?: SchaubildStelle
	readonly scene: Scene
	readonly lesegang?: Lesegang
}

// How a Schaubild of a group relates to the one in view: it is that one, lies in it, contains it,
// or lies in the same one.
export type SchaubildLage = 'aktuell' | 'liegtDarin' | 'enthaelt' | 'daneben'

// One Schaubild of a group (issue #366, gruppe.ts), numbered from 1.
export interface GruppenEintrag {
	readonly nummer: number
	readonly lage: SchaubildLage
	readonly schaubild: Schaubild
}

// A label of a Schaubild that stands on another one too (issue #367, schaubild-verweis.ts). `key` is
// the same on both, `text` is the label as this one has it, and `nodeIds` are its nodes that carry it.
export interface SchaubildVerweis {
	readonly key: string
	readonly text: string
	readonly nodeIds: readonly string[]
}

// Another Schaubild with the labels it shares with the one in view.
export interface VerwandtesSchaubild {
	readonly schaubild: Schaubild
	readonly verweise: readonly SchaubildVerweis[]
}

// The page that lists the Schaubilder of a Werk (issue #373, schaubild-uebersicht.ts).
export interface SchaubildUebersicht extends PageDocument {
	readonly werkId: string
}

// One resolved document type per kind.
export interface KindMap {
	readonly seite: Seite
	readonly viertel: Viertel
	readonly zentrum: Zentrum
	readonly aufsatz: Aufsatz
	readonly kapitel: Kapitel
	readonly abschnitt: Abschnitt
	readonly thema: Thema
	readonly rundgang: Rundgang
	readonly station: Station
	readonly dossier: Dossier
	readonly dossierEintrag: DossierEintrag
	readonly mosaikBaustein: MosaikBaustein
	readonly ereignis: Ereignis
	readonly person: Person
	readonly werk: Werk
	readonly teil: Teil
	readonly schaubild: Schaubild
	readonly schaubildUebersicht: SchaubildUebersicht
}

// A set of resolved documents, one list per kind. The German graph, each
// configured locale's translated view and the visible-documents index are
// all this one shape.
export type ContentSet = { readonly [K in ContentKind]: readonly KindMap[K][] }

// A document of any type, tagged by its kind — the one shape resolveUrl and
// getLocalizedDocuments return, so a caller narrows on `kind` once.
export type ContentDocument = {
	readonly [K in ContentKind]: { readonly kind: K; readonly document: KindMap[K] }
}[ContentKind]

// A document found by its URL: `locale` is set for a configured locale's own
// prefixed URL and absent for a German one.
export type ResolvedDocument = ContentDocument & { readonly locale?: string }

// The hierarchy of content as it sits in the site (glossary: Navigation).
// Breadcrumbs and previous/next are views of this hierarchy, not written down
// separately. `number` is only ever set on a previous/next neighbour whose
// own type carries one (a Viertel); a caller formats it, the same way
// ortsleiste.tsx formats a Viertel's own number — this is data, not a
// formatted string.
export interface NavigationLink {
	readonly id: string
	readonly url: string
	readonly title: string
	readonly number?: number
}

export interface NavigationNode extends NavigationLink {
	readonly children: readonly NavigationNode[]
}

// Which documents a graph exposes: a Draft only in development.
export type Visibility = (document: { readonly draft: boolean }) => boolean
