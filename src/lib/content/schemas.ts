import { z } from 'zod'

import { STRAENGE } from './locations'

// Every content type's frontmatter starts from these four fields (ADR-0002),
// so a Draft (glossary) can be set on any type (issue #33): written and
// checked but not yet published. A production build or content:check leaves a
// Draft out of every list, count, Menu, the Sitemap and the build itself;
// `next dev` is the one place it still renders (graph.ts's `development`
// option).
const baseShape = {
	title: z.string().min(1),
	description: z.string().min(1),
	shortTitle: z.string().min(1).optional(),
	draft: z.boolean().default(false),
}

// A quote with its source (issue #124): `zusatz` is the speaker's role or the
// quote's origin, not the quote itself. The Leitthema's `zitat` and the
// Startseite's (issue #129, epic #128) share this one shape instead of each
// declaring their own text/quelle/zusatz fields.
export const zitatSchema = z.object({
	text: z.string().min(1),
	quelle: z.string().min(1),
	zusatz: z.string().min(1).optional(),
})

export type Zitat = z.infer<typeof zitatSchema>

// The first content type (ADR-0002). Each type gets its own schema here as the
// content layer grows.
//
// `tagline`, `heading` and `intro` are the Startseite's own Hero copy, and
// `zitat` its own testimonial, in the shared Zitat shape above (issue #129,
// epic #128). All four are optional on every Seite, since the schema can't
// tell the Startseite from any other by its frontmatter alone; only the
// Startseite reads `heading`, `intro` and `zitat`. The Sitemap Seite's own
// Seitenkopf (issue #136) reads `tagline` too, as its kicker.
// One milestone of the Chronik (glossary: Chronik-Eintrag, issue #190): a
// Projekt or Presse entry, embedded directly in the Chronik Seite's own
// `eintraege` (below) rather than a document of its own — unlike an
// Ereignis, it has no page. `typ` is its own open Badge label ("Projekt",
// "Presse"), `meta` its meta line and `titel` its own title, separate from
// the body `text` (the epic's Implementation Decisions table). `dossierId`
// is its own optional reference to the Dossier that tells it in full,
// checked against the actual Dossier by `references.ts`, not here.
export const chronikEintragSchema = z.object({
	jahr: z.number().int(),
	typ: z.string().min(1),
	meta: z.string().min(1),
	titel: z.string().min(1),
	text: z.string().min(1),
	dossierId: z.string().min(1).optional(),
})

export type ChronikEintragFrontmatter = z.infer<typeof chronikEintragSchema>

// A date as precise as it is known: a year, a month or a day ("1993", "2022-08",
// "2015-09-05"). YAML reads a bare year as a number.
const datumSchema = z
	.union([z.number(), z.string()])
	.transform(String)
	.refine(
		(datum) => {
			if (!/^\d{4}(-\d{2}){0,2}$/.test(datum)) return false
			const date = new Date(datum)
			return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(datum)
		},
		{ message: 'expected a date as YYYY, YYYY-MM or YYYY-MM-DD' },
	)

// One version of a Werk (glossary: Fassung, issue #321), an entry of the
// Werkgeschichte's own `fassungen` without a page of its own. `woerter` is the
// length, if it is known. `aktuell` marks the published version. `gliederung` is
// the outline of an earlier version whose text is not published.
const fassungSchema = z
	.object({
		werkId: z.string().min(1),
		datum: datumSchema,
		titel: z.string().min(1),
		text: z.string().min(1),
		woerter: z.number().int().positive().optional(),
		aktuell: z.boolean().default(false),
		gliederung: z
			.array(
				z.object({
					titel: z.string().min(1),
					unterpunkte: z.array(z.string().min(1)).default([]),
				}),
			)
			.min(1)
			.optional(),
	})
	.refine(({ aktuell, gliederung }) => !(aktuell && gliederung), {
		path: ['gliederung'],
		message: 'only an earlier Fassung has an outline: the current one is published',
	})

export type FassungFrontmatter = z.infer<typeof fassungSchema>

// `eintraege` (issue #190) is the Chronik Seite's own typed list of
// Chronik-Einträge, optional on every Seite for the same reason `tagline`,
// `heading`, `intro` and `zitat` are (above): the schema can't single out one
// Seite by its frontmatter alone. Only the Chronik Seite sets it.
// `bibliothekIds` (issue #192) is the Startseite's own "Aus der Bibliothek"
// section: up to three references to an Aufsatz, Dossier or Mosaik-Baustein,
// resolved and checked for a missing or Draft target at build time
// (bibliothek.ts's resolveStartBibliothekIds) — optional for the same reason,
// and left empty to leave the section out entirely. Only the Startseite sets
// it. `fassungen` (issue #321) is the Werkgeschichte's own; on any other Seite it
// fails (werkgeschichte.ts). `zurPerson` (issue #313) is the Einstieg's own short
// note on the author of the Werke, with a reference to that Person.
export const seiteFrontmatterSchema = z.object({
	...baseShape,
	tagline: z.string().min(1).optional(),
	heading: z.string().min(1).optional(),
	intro: z.string().min(1).optional(),
	zitat: zitatSchema.optional(),
	eintraege: z.array(chronikEintragSchema).optional(),
	bibliothekIds: z.array(z.string().min(1)).max(3).optional(),
	fassungen: z.array(fassungSchema).optional(),
	zurPerson: z.object({ personId: z.string().min(1), text: z.string().min(1) }).optional(),
})

export type SeiteFrontmatter = z.infer<typeof seiteFrontmatterSchema>

// meta.json holds only an ordered list of child IDs (issue #26) — nothing else,
// so the schema is the list itself, not a wrapping object. The same schema
// reads every order file: a folder's Seite order, the Viertel order
// (wissensstadt/stadt/meta.json) and a Kapitel's Abschnitt order.
export const metaSchema = z.array(z.string().min(1))

// A Rundgang's Station order: the same list, but never empty. A Rundgang with
// no Station has nowhere to start ("Rundgang starten") and no Route.
export const stationOrderSchema = metaSchema.min(1, 'lists no Station')

// A Werk's Teil order, never empty either: a Werk has at least one Teil (ADR-0008).
export const teilOrderSchema = metaSchema.min(1, 'lists no Teil')

// What the site configures per Strang (glossary, issue #301): its tagline and
// the ID of its front page, `""` for the document at `/`. front-page.ts checks
// the ID against the loaded documents and says when a Strang can go without one.
const strangSchema = z.strictObject({
	tagline: z.string().min(1),
	frontPageId: z.string().optional(),
})

// Site-wide facts (issue #27): one data file, read by the header, footer and
// metadata instead of each restating the same facts.
export const siteSchema = z.object({
	name: z.string().min(1),
	straenge: z.record(z.enum(STRAENGE), strangSchema),
	baseUrl: z.url(),
	repository: z.url(),
	copyright: z.string().min(1),
})

export type Site = z.infer<typeof siteSchema>

// A Menu entry (glossary: Menu) is either a content reference, whose label
// comes from the target, or an external link with its own label — a Menu
// never restates a content entry's label (issue #27). A content entry may
// name any content type's document.
const menuContentEntrySchema = z.strictObject({ id: z.string().min(1) })
const menuExternalEntrySchema = z.strictObject({ url: z.url(), label: z.string().min(1) })
export const menuEntrySchema = z.union([menuContentEntrySchema, menuExternalEntrySchema])
export type MenuEntry = z.infer<typeof menuEntrySchema>

// A Menu group (glossary: Menu group): a label with its own ordered,
// non-empty list of Menu entries, such as a footer column (issue #79). A
// Menu holds either entries or groups, never both — menuSchema's superRefine
// below is what enforces that, since the two shapes don't otherwise overlap.
export const menuGroupSchema = z.strictObject({
	label: z.string().min(1),
	entries: z.array(menuEntrySchema).min(1, 'menu group has no entries'),
})
export type MenuGroup = z.infer<typeof menuGroupSchema>

const menuItemSchema = z.union([menuEntrySchema, menuGroupSchema])
export type MenuItem = z.infer<typeof menuItemSchema>

export function isMenuGroup(item: MenuItem): item is MenuGroup {
	return 'entries' in item
}

export function isMenuEntry(item: MenuItem): item is MenuEntry {
	return !isMenuGroup(item)
}

export const menuSchema = z.array(menuItemSchema).superRefine((items, ctx) => {
	const groupCount = items.filter(isMenuGroup).length
	if (groupCount > 0 && groupCount < items.length) {
		ctx.addIssue({ code: 'custom', message: 'menu mixes Menu entries and Menu groups' })
	}
})

// A Viertel's short profile (glossary: Steckbrief). Structured fields, not
// prose, so the Viertel page can render each one under its own label
// (issue #28).
export const viertelSteckbriefSchema = z.object({
	prozessansatz: z.string().min(1),
	bauform: z.string().min(1),
	prozessdokument: z.string().min(1),
	// Optional: the Xeniapolis source never states a Viertel's place in the
	// Stadtzentrum, so a migrated Viertel omits the field instead of holding a
	// Platzhalter (issue #239 gate); the Steckbrief then shows three Fakten.
	imStadtzentrum: z.string().min(1).optional(),
})

export type ViertelSteckbrief = z.infer<typeof viertelSteckbriefSchema>

// A Viertel's number comes from its position in wissensstadt/stadt/meta.json
// (loader.ts), never from frontmatter — there is deliberately no `number`
// field here, so one in a document's frontmatter is parsed and dropped.
//
// `hinweisId` (issue #93) is an optional reference to a document of any type
// (the same any-type reference Menus use, references.ts's
// resolveAnyReference), resolved to that document's Short title and URL for
// the Viertel page's Hinweis link. `untertitel` is the Viertel's own
// subtitle, independent of it.
export const viertelFrontmatterSchema = z.object({
	...baseShape,
	leitsatz: z.string().min(1),
	steckbrief: viertelSteckbriefSchema,
	untertitel: z.string().min(1).optional(),
	hinweisId: z.string().min(1).optional(),
})

export type ViertelFrontmatter = z.infer<typeof viertelFrontmatterSchema>

// The Zentrum's own Steckbrief (issue #237): the same shape as a Viertel's,
// minus `imStadtzentrum` — the Zentrum is the Stadtzentrum, so it has no
// place within it to name.
export const zentrumSteckbriefSchema = viertelSteckbriefSchema.omit({ imStadtzentrum: true })

export type ZentrumSteckbrief = z.infer<typeof zentrumSteckbriefSchema>

// The Zentrum isn't a Viertel (glossary) and has no Leitsatz or number — its
// frontmatter is the Seite's shared shape plus its own Steckbrief. Optional
// (issue #237): the schema can't tell the one real Zentrum document from the
// many fixture Zentrum documents other components' tests load alongside
// their own content, the same reasoning `seiteFrontmatterSchema`'s own
// Start-only fields use above.
export const zentrumFrontmatterSchema = z.object({
	...baseShape,
	steckbrief: zentrumSteckbriefSchema.optional(),
})

export type ZentrumFrontmatter = z.infer<typeof zentrumFrontmatterSchema>

// An Aufsatz (glossary) belongs to one Viertel, named by reference (issue
// #29): `viertelId` holds another document's ID, checked against the actual
// Viertel by `references.ts`, not here — a schema can't see the rest of the
// graph. The `...Id` suffix also keeps the value out of the spell check
// (cspell.json's frontmatter-identifier pattern).
//
// `autor`, `jahr` and `originalUrl` (issue #190) are its own optional,
// free-standing fields — the original text's author, year and source link,
// in the same spirit as an Abschnitt's own `jahr` (PRODUCT.md: original Xenia
// texts stay verbatim). `englischeFassungId` optionally names this Aufsatz's
// English version, another Aufsatz, checked against the actual Aufsatz the
// same way `viertelId` is.
export const aufsatzFrontmatterSchema = z.object({
	...baseShape,
	viertelId: z.string().min(1),
	autor: z.string().min(1).optional(),
	jahr: z.number().int().optional(),
	originalUrl: z.url().optional(),
	englischeFassungId: z.string().min(1).optional(),
})

export type AufsatzFrontmatter = z.infer<typeof aufsatzFrontmatterSchema>

// A Dossier (glossary, issue #190) is a curated collection of original-source
// entries gathered under one theme. `typ` is its own open Badge label
// (Ausstellung, Leitbild, Presse, Präsentation, …); `zeitraum` is display
// text, not a computed range. Its entries (glossary: Dossier-Eintrag, issue
// #230) sit in this Dossier's own folder, each its own document — no longer
// an inline `inhalt` list here, so its Umfang line and Dauer are computed
// from them, never written in this frontmatter (dossier.ts). `zitate` are
// plain strings (the epic: "Figma shows no source"), unlike the shared
// `zitatSchema` above. `ereignisId` and `viertelId` are its own optional
// references, checked against the actual Ereignis and Viertel by
// `references.ts`, the same way `viertelId` is for every other type;
// `originalUrl` is a free-standing field, the same shape as an Aufsatz's own.
export const dossierFrontmatterSchema = z.object({
	...baseShape,
	typ: z.string().min(1),
	zeitraum: z.string().min(1),
	zitate: z.array(z.string().min(1)).optional(),
	ereignisId: z.string().min(1).optional(),
	viertelId: z.string().min(1).optional(),
	originalUrl: z.url().optional(),
})

export type DossierFrontmatter = z.infer<typeof dossierFrontmatterSchema>

// A Dossier-Eintrag (glossary, issue #230) belongs to its Dossier by folder
// location, replacing the old inline, page-less `inhalt` item above now that
// an entry needs its own body: `typ` is its own open Badge label, the same
// role the inline item's `typ` played; `quelle` and `minuten` are its own
// optional, free-standing fields, carried over unchanged. Its position and
// number come from its Dossier's own meta.json order when editors set one,
// or the loader's own read order otherwise — the same optional-order split
// the Dossier itself already makes (dossier-eintrag.ts), never frontmatter.
export const dossierEintragFrontmatterSchema = z.object({
	...baseShape,
	typ: z.string().min(1),
	quelle: z.string().min(1).optional(),
	minuten: z.number().int().positive().optional(),
})

export type DossierEintragFrontmatter = z.infer<typeof dossierEintragFrontmatterSchema>

// A Mosaik-Baustein (glossary, issue #190) is built from one or more
// Abschnitte, by reference: `abschnittIds` is the non-empty list of Abschnitt
// IDs, each checked against the actual Abschnitt by `references.ts`. Its
// label and Viertel are derived from them (mosaik-baustein.ts), never written
// here. `quelle` is its own free-standing source label (e.g. "XENARIO
// 64/96"), not derived.
export const mosaikBausteinFrontmatterSchema = z.object({
	...baseShape,
	abschnittIds: z.array(z.string().min(1)).min(1, 'Mosaik-Baustein has no Abschnitt'),
	quelle: z.string().min(1),
})

export type MosaikBausteinFrontmatter = z.infer<typeof mosaikBausteinFrontmatterSchema>

// An Ereignis (glossary, issue #190) is a dated milestone with its own page.
// `jahr` is required — unlike Abschnitt's or Aufsatz's own, it's what the
// Chronik's merged timeline (chronik.ts) sorts every Ereignis and
// Chronik-Eintrag by. `typ` is its own open Badge label, starting with
// "Ausstellung"; `zeitraum` and `ort` are display text, required since the
// Steckbrief always names when and where. `veranstalter`, `anlass` and
// `originalUrl` are optional, free-standing fields; `themaId` is an optional
// reference to the Thema it belongs to, checked against the actual Thema by
// `references.ts`, the same way a Rundgang's `themaId` is.
export const ereignisFrontmatterSchema = z.object({
	...baseShape,
	jahr: z.number().int(),
	typ: z.string().min(1),
	zeitraum: z.string().min(1),
	ort: z.string().min(1),
	veranstalter: z.string().min(1).optional(),
	anlass: z.string().min(1).optional(),
	themaId: z.string().min(1).optional(),
	originalUrl: z.url().optional(),
})

export type EreignisFrontmatter = z.infer<typeof ereignisFrontmatterSchema>

// A Person (glossary) is someone who worked on the project: its own page
// under `/wissensstadt/mitwirkende/{slug}`, listed on the Mitwirkende credits page.
// `gruppe` splits that page into the Team and the Partner; `aufgabe` is the
// task shown beside the name.
export const personFrontmatterSchema = z.object({
	...baseShape,
	gruppe: z.enum(['team', 'partner']),
	aufgabe: z.string().min(1),
})

export type PersonFrontmatter = z.infer<typeof personFrontmatterSchema>

// A Kapitel (glossary) belongs to one Viertel, by reference (issue #30), the
// same reference shape as Aufsatz's viertelId. Its number and URL come from
// that Viertel (kapitel.ts), never from frontmatter. `untertitel` (issue #93)
// is its own optional subtitle.
export const kapitelFrontmatterSchema = z.object({
	...baseShape,
	viertelId: z.string().min(1),
	untertitel: z.string().min(1).optional(),
})

export type KapitelFrontmatter = z.infer<typeof kapitelFrontmatterSchema>

// A Thema (glossary) is the Leitthema or a Themen-Ort (issue #31). The
// Leitthema has no Kapitel reference; a Themen-Ort's `kapitelId` names the
// one Kapitel it branches off from, checked against the actual Kapitel by
// `references.ts`, not here — the same split Aufsatz's `viertelId` makes.
// `leitsatz` (issue #124) is any Thema's own optional hero quote. `zitat` is
// the Leitthema's own pull-quote in the shared shape above, and
// `weiterfuehrendIds` a Themen-Ort's own optional list of further Aufsätze,
// each checked against the actual Aufsatz by `references.ts`'s same
// resolver a single reference field uses, once per listed ID; its label and
// description come from the target, its URL from the graph (thema.ts).
// `teaser` (issue #149) is any Thema's own optional, translatable one-line
// lead, shown on its Thema-Kachel and Thema-Karte. The superRefine below
// holds each to its own role — the same kind of within-schema cross-field
// check menuSchema's superRefine makes for a Menu's entries and groups.
export const themaFrontmatterSchema = z
	.object({
		...baseShape,
		kapitelId: z.string().min(1).optional(),
		leitsatz: z.string().min(1).optional(),
		zitat: zitatSchema.optional(),
		weiterfuehrendIds: z.array(z.string().min(1)).optional(),
		teaser: z.string().min(1).optional(),
	})
	.superRefine((thema, ctx) => {
		if (thema.kapitelId === undefined && thema.weiterfuehrendIds !== undefined) {
			ctx.addIssue({
				code: 'custom',
				path: ['weiterfuehrendIds'],
				message:
					'weiterfuehrendIds is a Themen-Ort field; the Leitthema has no Kapitel to branch from',
			})
		}
		if (thema.kapitelId !== undefined && thema.zitat !== undefined) {
			ctx.addIssue({
				code: 'custom',
				path: ['zitat'],
				message: 'zitat is the Leitthema field; a Themen-Ort has none',
			})
		}
	})

export type ThemaFrontmatter = z.infer<typeof themaFrontmatterSchema>

// An Abschnitt (glossary) belongs to one Kapitel by its folder location, not
// by reference. Its position, number and URL come from the Kapitel's own
// meta.json order (abschnitt.ts), never from frontmatter. `leitsatz` (issue
// #93) is its own pull-quote, independent of a Viertel's; `jahr` is the year
// of the original Xenia text it carries (PRODUCT.md: texts stay verbatim).
export const abschnittFrontmatterSchema = z.object({
	...baseShape,
	leitsatz: z.string().min(1).optional(),
	jahr: z.number().int().optional(),
})

export type AbschnittFrontmatter = z.infer<typeof abschnittFrontmatterSchema>

// A Rundgang (glossary) is an ordered sequence of Stationen with an
// introduction — its body. Its Stationen sit in its own folder (issue #32),
// ordered by their own meta.json; nothing here orders them, the same split
// Kapitel/Abschnitt makes. Its own number and order come from
// wissensstadt/rundgaenge/meta.json instead (issue #116), also not read here.
// `leitsatz` and `kennzeichen` are optional, free-standing fields (a pull
// quote and a badge text); `themaId` is an optional reference to the Thema
// this Rundgang tells, checked against the actual Thema by `references.ts`,
// not here — a published Rundgang naming a missing or Draft Thema fails.
export const rundgangFrontmatterSchema = z.object({
	...baseShape,
	leitsatz: z.string().min(1).optional(),
	kennzeichen: z.string().min(1).optional(),
	themaId: z.string().min(1).optional(),
})

export type RundgangFrontmatter = z.infer<typeof rundgangFrontmatterSchema>

// A Station (glossary) belongs to its Rundgang by folder location. It
// usually stands at one Viertel or the Zentrum, by reference (issue #32, the
// same reference shape as Aufsatz's and Kapitel's `viertelId`, except its
// target collection is the Viertel and the Zentrum together) — but `ortId`
// is optional (issue #116), since some Stationen stand at none. `lage` is
// its own optional, free-standing location note.
export const stationFrontmatterSchema = z.object({
	...baseShape,
	ortId: z.string().min(1).optional(),
	lage: z.string().min(1).optional(),
})

export type StationFrontmatter = z.infer<typeof stationFrontmatterSchema>

// A Werk (glossary, ADR-0008): `zaehlung` is its numbering style, set once for
// all its Teile. Their numbers come from the Werk's order file (werk.ts). The
// others are written as they read. `untertitel`, `autor`, `entstehung` and
// `stand` stand in the head of its page (issue #314): `entstehung` is a line on
// its years ("Entstanden 2019 bis 2025"), `stand` the date of the text, which can
// carry a note ("1998, unvollendet"). `jahre` is the years alone ("2019 bis
// 2025"), for its entry on the Einstieg (issue #313). `vorstufen` says that
// earlier versions of it are told in the Werkgeschichte.
export const werkFrontmatterSchema = z.object({
	...baseShape,
	zaehlung: z.enum(['arabisch', 'roemisch']),
	untertitel: z.string().min(1),
	autor: z.string().min(1),
	entstehung: z.string().min(1),
	jahre: z.string().min(1),
	stand: z.string().min(1),
	vorstufen: z.boolean().optional(),
})

export type WerkZaehlung = z.infer<typeof werkFrontmatterSchema>['zaehlung']

// A Teil (glossary, ADR-0008) belongs to its Werk by folder location. `rolle`
// says where it stands in the Werk, `zustand` what to know about its
// manuscript as a whole. A Teil that was never worked into the series is always
// an Anhang. `vermerk` is a short note under its title on the page of the Werk,
// such as "Zehn von zwölf Kapiteln fehlen" (issue #314). `stand` is the date of
// the text as the manuscript gives it, so it is display text ("Frühjahr 1999"),
// not a date.
export const teilFrontmatterSchema = z
	.object({
		...baseShape,
		rolle: z.enum(['prolog', 'teil', 'anhang']),
		zustand: z.enum(['vollstaendig', 'luecke', 'nicht-eingearbeitet']),
		vermerk: z.string().min(1).optional(),
		stand: z.string().min(1).optional(),
	})
	.superRefine((teil, ctx) => {
		if (teil.zustand === 'nicht-eingearbeitet' && teil.rolle !== 'anhang') {
			ctx.addIssue({
				code: 'custom',
				path: ['rolle'],
				message: 'a Teil in the state "nicht-eingearbeitet" has the role "anhang"',
			})
		}
	})

export type TeilRolle = z.infer<typeof teilFrontmatterSchema>['rolle']
export type TeilZustand = z.infer<typeof teilFrontmatterSchema>['zustand']

// A translation file's frontmatter (issue #36, ADR-0001): every field is
// optional, since a translation need not repeat one it doesn't change.
// Title, Short title, description and slug are translatable on every type;
// a Viertel's translation schema adds its own Leitsatz, Steckbrief and
// Untertitel, a Kapitel's its own Untertitel, an Abschnitt's its own
// Leitsatz and Jahr (issue #93). `hinweisId` stays out of every translation
// schema: it's a reference, and references are never translatable
// (content-layer.md). The loader allows exactly the keys of the type's
// translation schema — any other key (draft, a reference, …) is a
// validation error naming the file and the key, never silently ignored.
export const translationFrontmatterSchema = z.object({
	title: z.string().min(1).optional(),
	shortTitle: z.string().min(1).optional(),
	description: z.string().min(1).optional(),
	slug: z.string().min(1).optional(),
})

export const viertelTranslationFrontmatterSchema = translationFrontmatterSchema.extend({
	leitsatz: z.string().min(1).optional(),
	steckbrief: viertelSteckbriefSchema.optional(),
	untertitel: z.string().min(1).optional(),
})

export const kapitelTranslationFrontmatterSchema = translationFrontmatterSchema.extend({
	untertitel: z.string().min(1).optional(),
})

// A Thema additionally translates its own Teaser (issue #149).
export const themaTranslationFrontmatterSchema = translationFrontmatterSchema.extend({
	teaser: z.string().min(1).optional(),
})

export const abschnittTranslationFrontmatterSchema = translationFrontmatterSchema.extend({
	leitsatz: z.string().min(1).optional(),
	jahr: z.number().int().optional(),
})

// A Werk additionally translates its subtitle, years and Stand, but not its
// author, and a Teil its Vermerk (issue #314).
export const werkTranslationFrontmatterSchema = translationFrontmatterSchema.extend({
	untertitel: z.string().min(1).optional(),
	entstehung: z.string().min(1).optional(),
	jahre: z.string().min(1).optional(),
	stand: z.string().min(1).optional(),
})

export const teilTranslationFrontmatterSchema = translationFrontmatterSchema.extend({
	vermerk: z.string().min(1).optional(),
})

// The widest shape across every type's translation schema, inferred from
// all of them rather than hand-duplicating their fields, so one of them
// growing a field can't silently drift from this type. Used only as
// Translation's frontmatter type (loader.ts); each type's own schema above
// still enforces which fields its translation file may actually set.
export type TranslationFrontmatter = z.infer<typeof viertelTranslationFrontmatterSchema> &
	z.infer<typeof kapitelTranslationFrontmatterSchema> &
	z.infer<typeof abschnittTranslationFrontmatterSchema> &
	z.infer<typeof themaTranslationFrontmatterSchema> &
	z.infer<typeof werkTranslationFrontmatterSchema> &
	z.infer<typeof teilTranslationFrontmatterSchema>
