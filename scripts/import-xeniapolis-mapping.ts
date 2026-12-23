// The mapping rules of the Xeniapolis importer (issue #172): one inventory
// record of the old repo in, one table row out. Pure: no file system access,
// so import-xeniapolis.mts feeds it the inventory and the source titles.
//
// The status and the target type follow #170: Zentrum, eight Viertel, the
// Leitthema "Eine Welt für morgen" as Kapitel with Abschnitte, the tours as
// Rundgänge with Stationen, the Wertschöpfung essays and bios as Aufsätze. The
// Bibliothek (Medienspiegel, Präsentationen, Telepolis, CeBIT) and the MOSAIK
// pages are migrated by their own sub-issues of epic #228; an Aufsatz page no
// rule has written yet stays deferred with a target proposal. The Idee page
// is excluded.

import type { ContentKind } from '../src/lib/content/index'
import { kindOfPath } from '../src/lib/content/index'

// `under-construction` is no longer a valid status (issue #239, issue #241's
// own `/baustelle.html` special case in `decide` below already turns the
// site's one shared under-construction page into `excluded` before this type
// is ever consulted).
export type Status = 'migrated' | 'deferred' | 'excluded' | 'chrome' | 'http-error' | 'unmapped'

export interface InventoryRecord {
	url: string
	title: string
	targetPath: string
	disposition: string
	notes: string
}

// The approved mapping table the gates read: `xeniapolis-import-mapping.json`.
export interface MappingTable {
	readonly rows: readonly Row[]
}

export interface Target {
	kind: ContentKind
	id: string
}

export interface Row {
	source: string
	status: Status
	sourceFile: string | null
	target: Target | null
	viertel: string | null
	note: string
	unclear: string | null
}

// Viertel in their `wissensstadt/stadt/meta.json` order: Kapitel n of the Leitthema is set
// in Viertel n.
const VIERTEL = [
	{ code: 'ann', slug: 'annaeherung' },
	{ code: 'mar', slug: 'maerkte-kooperation' },
	{ code: 'kon', slug: 'kontexte' },
	{ code: 'ins', slug: 'inszenierung' },
	{ code: 'zuk', slug: 'zukunft' },
	{ code: 'wer', slug: 'wertschoepfung' },
	{ code: 'pot', slug: 'potenziale' },
	{ code: 'fue', slug: 'fuehrung' },
]

const LEITTHEMA_DIR = 'wissensstadt/leitthema'
const RUNDGAENGE_DIR = 'wissensstadt/rundgaenge'
const AUFSATZ_DIR = 'wissensstadt/bibliothek/aufsaetze'
const PERSON_DIR = 'wissensstadt/mitwirkende'
const DOSSIER_DIR = 'wissensstadt/bibliothek/dossiers'
const MOSAIK_DIR = 'wissensstadt/bibliothek/mosaik-bausteine'

const DOSSIER_PRESSE = `${DOSSIER_DIR}/xenia-im-spiegel-der-presse`
const DOSSIER_CEBIT = `${DOSSIER_DIR}/xenia-auf-der-cebit-95`
const DOSSIER_TELEPOLIS = `${DOSSIER_DIR}/xenia-in-telepolis-95`
const DOSSIER_PRAESENTATIONEN = `${DOSSIER_DIR}/praesentationen`

// The written Stationen of "Besuch im Zentrum", one per Viertel in source
// order (/ann/besuch1-8.html): their folder slugs are fixed by the content
// tree and wissensstadt/rundgaenge/besuch-im-zentrum/meta.json, not derived from the
// source section titles ("Das Viertel der Annäherung …").
const BESUCH_STATION_SLUGS = [
	'in-der-annaeherung',
	'maerkte-kooperation',
	'kontexte',
	'in-der-inszenierung',
	'zukunft',
	'wertschoepfung',
	'potenziale',
	'fuehrung',
]

// The one "Erste Annäherung" Station whose written folder isn't named after
// its source file (xeniapolis-written-pages.md: the existing slug was kept).
const KURZUEBERBLICK_STATION_SLUGS: Record<string, string> = {
	'/ann/kurzueb5.html': 'netzwerk-der-wissensstaedte',
}

// The one Mosaik-Baustein whose pre-existing scaffold folder (predating #170,
// xeniapolis-gate-rules.ts) isn't named after its own source title's slug
// ("Kondratieff's Zyklen" → "kondratieffs-zyklen"): kept the existing folder,
// the same reasoning as KURZUEBERBLICK_STATION_SLUGS above.
const MOSAIK_BAUSTEIN_SLUGS: Record<string, string> = {
	'/pot/msk02.html': 'kondratieff-zyklen',
}

const UMLAUTS: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' }

function slugify(text: string): string {
	return text
		.toLowerCase()
		.replace(/[äöüß]/g, (char) => UMLAUTS[char] ?? char)
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/&[a-z]+;/g, ' ')
		.replace(/['’´`]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
}

// Hands out one slug per name within a namespace; a repeat gets `-2`, `-3`, in
// the order the rows are mapped, so the table stays stable between runs.
class Slugs {
	private readonly taken = new Map<string, Set<string>>()
	private readonly byKey = new Map<string, string>()

	reserve(namespace: string, slug: string): void {
		this.set(namespace).add(slug)
	}

	// One slug per key: a second page of the same source file gets the first's.
	claimOnce(key: string, namespace: string, base: string): string {
		const known = this.byKey.get(key)
		if (known !== undefined) return known
		const slug = this.claim(namespace, base)
		this.byKey.set(key, slug)
		return slug
	}

	claim(namespace: string, base: string): string {
		const set = this.set(namespace)
		let slug = base
		for (let n = 2; set.has(slug); n += 1) slug = `${base}-${n}`
		set.add(slug)
		return slug
	}

	private set(namespace: string): Set<string> {
		let set = this.taken.get(namespace)
		if (set === undefined) {
			set = new Set()
			this.taken.set(namespace, set)
		}
		return set
	}
}

export interface MapContext {
	// Frontmatter title of a source file, or undefined when it has none.
	sourceTitle(sourceFile: string): string | undefined
}

interface Decision {
	status: Status
	target: Target | null
	viertel?: string
	note: string
	unclear?: string
}

function baseName(file: string): string {
	return file.replace(/^.*\//, '').replace(/\.mdx$/, '')
}

function afterColon(title: string): string {
	return title.replace(/^[^:]*:\s*/, '')
}

function viertelId(index: number): string {
	return `wissensstadt/stadt/${VIERTEL[index].slug}`
}

export function mapInventory(records: readonly InventoryRecord[], context: MapContext): Row[] {
	const slugs = new Slugs()
	// The Bibliothek's three kinds share one flat URL namespace (ADR-0005), so
	// the existing Dossier slugs are taken before any Aufsatz or Mosaik-Baustein
	// asks for one.
	for (const id of [DOSSIER_PRESSE, DOSSIER_CEBIT, DOSSIER_TELEPOLIS, DOSSIER_PRAESENTATIONEN]) {
		slugs.reserve('bibliothek', baseName(id))
	}

	// A Kapitel's slug comes from its own page and is shared by its Abschnitte.
	const kapitelSlugs = new Map<number, string>()
	for (const record of records) {
		const chapter = /^\/kon\/ewelt([1-8])\.html$/.exec(pathOf(record))
		if (chapter)
			kapitelSlugs.set(Number(chapter[1]) - 1, slugify(record.title.replace(/^\d+:\s*/, '')))
	}

	const sorted = [...records].sort((a, b) =>
		pathOf(a) < pathOf(b) ? -1 : pathOf(a) > pathOf(b) ? 1 : 0,
	)
	const rows = sorted.map((record) => {
		const source = pathOf(record)
		const sourceFile = record.targetPath === '' ? null : record.targetPath
		const decision = decide(record, source, sourceFile, { context, slugs, kapitelSlugs })
		return {
			source,
			status: decision.status,
			sourceFile,
			target: decision.target,
			viertel: decision.viertel ?? null,
			note: decision.note,
			unclear: decision.unclear ?? null,
		} satisfies Row
	})

	return nameNotCarriedSentences(flagSharedFiles(rows))
}

function pathOf(record: InventoryRecord): string {
	return new URL(record.url).pathname
}

function inventoryStatus(record: InventoryRecord): Status | undefined {
	switch (record.disposition) {
		case 'chrome':
		case 'http-error':
			return record.disposition
		default:
			return undefined
	}
}

interface State {
	context: MapContext
	slugs: Slugs
	kapitelSlugs: Map<number, string>
}

function decide(
	record: InventoryRecord,
	source: string,
	sourceFile: string | null,
	state: State,
): Decision {
	// The one shared "under construction" page has no content of its own (#241).
	if (source === '/baustelle.html') {
		return {
			status: 'excluded',
			target: null,
			note: 'Geteilte Under-construction-Seite, kein Inhalt.',
		}
	}
	const kept = inventoryStatus(record)
	if (kept !== undefined) {
		return { status: kept, target: null, note: record.notes === '—' ? '' : record.notes }
	}

	const decision = decideContent(record, source, sourceFile, state)
	if (decision === undefined) {
		return { status: 'unmapped', target: null, note: 'Keine Regel für diese Quellseite.' }
	}
	return decision
}

function decideContent(
	record: InventoryRecord,
	source: string,
	sourceFile: string | null,
	state: State,
): Decision | undefined {
	const { context, slugs, kapitelSlugs } = state
	let match: RegExpExecArray | null

	if (source === '/zen/zenstart.html') {
		return {
			status: 'migrated',
			target: { kind: 'zentrum', id: 'wissensstadt/stadt/zentrum' },
			note: 'Zentrum.',
		}
	}
	if (source === '/zen/impress.html') {
		return {
			status: 'excluded',
			target: null,
			note: 'Impressum wird neu geschrieben, nicht aus der Quelle übernommen (außerhalb von #170).',
		}
	}

	// <code>/<code>start.html: the Viertel's own page.
	match = /^\/([a-z]{3})\/\1start\.html$/.exec(source)
	if (match) {
		const index = VIERTEL.findIndex((viertel) => viertel.code === match![1])
		if (index >= 0) {
			return {
				status: 'migrated',
				target: { kind: 'viertel', id: viertelId(index) },
				note: 'Startseite des Viertels.',
				unclear: STARTSEITE_UNCLEAR[match[1]],
			}
		}
	}

	// Leitthema: ewelt<n> is Kapitel n, ewelt<n><a-h> its Abschnitt.
	match = /^\/kon\/ewelt([1-8])([a-h])?\.html$/.exec(source)
	if (match) {
		const index = Number(match[1]) - 1
		const kapitel = `${LEITTHEMA_DIR}/${kapitelSlugs.get(index) ?? `kapitel-${index + 1}`}`
		if (match[2] === undefined) {
			return {
				status: 'migrated',
				target: { kind: 'kapitel', id: kapitel },
				viertel: viertelId(index),
				note: `Kapitel ${index + 1} des Leitthemas, gesetzt im Viertel ${VIERTEL[index].slug}.`,
				// Kapitel 2 (index 1) shares one source file across all nine of
				// its own targets; flagSharedFiles below gives that case its own,
				// more specific unclear note, so it is left out here.
				...(index === 1 ? {} : { unclear: KAPITEL_TOC_UNCLEAR }),
			}
		}
		const slug = slugs.claim(kapitel, slugify(record.title.replace(/^\d+\.\d+:\s*/, '')))
		return {
			status: 'migrated',
			target: { kind: 'abschnitt', id: `${kapitel}/${slug}` },
			viertel: viertelId(index),
			note: `Abschnitt ${index + 1}.${match[2].charCodeAt(0) - 96} des Leitthemas.`,
		}
	}

	// Rundgang "Besuch im Zentrum": besuch1-8 are Stationen, besuch9 the Überblick.
	match = /^\/ann\/besuch(\d)\.html$/.exec(source)
	if (match) {
		if (match[1] === '9') {
			return {
				status: 'migrated',
				target: { kind: 'rundgang', id: `${RUNDGAENGE_DIR}/besuch-im-zentrum` },
				note: 'Überblick des Rundgangs.',
			}
		}
		const rundgang = `${RUNDGAENGE_DIR}/besuch-im-zentrum`
		return {
			status: 'migrated',
			target: {
				kind: 'station',
				id: `${rundgang}/${slugs.claim(rundgang, BESUCH_STATION_SLUGS[Number(match[1]) - 1] ?? slugify(afterColon(record.title)))}`,
			},
			note: 'Station des Rundgangs Besuch im Zentrum.',
		}
	}

	// Rundgang "Erste Annäherung": the Station is named after its target file.
	match = /^\/ann\/kurzueb\d\.html$/.exec(source)
	if (match && sourceFile !== null) {
		const rundgang = `${RUNDGAENGE_DIR}/erste-annaeherung`
		return {
			status: 'migrated',
			target: {
				kind: 'station',
				id: `${rundgang}/${slugs.claim(rundgang, KURZUEBERBLICK_STATION_SLUGS[source] ?? baseName(sourceFile))}`,
			},
			note: 'Station des Rundgangs Erste Annäherung.',
			// kurzueb5's own source, alone among the five, closes on "Zurück zu
			// den [Stadtrundgängen](…)" — a back-link sentence, page chrome like
			// the other Stationen's own nav lists, superseded by the real
			// Rundgang/Station navigation, not carried into the body.
			...(source === '/ann/kurzueb5.html'
				? {
						unclear:
							'Die Quelle schließt mit dem Rücklink-Satz "Zurück zu den Stadtrundgängen" — Seitenchrome, ersetzt durch die echte Rundgang-Navigation, nicht in den Textkörper übernommen.',
					}
				: {}),
		}
	}

	if (source === '/ann/umgeb1.html') {
		return {
			status: 'migrated',
			target: { kind: 'rundgang', id: `${RUNDGAENGE_DIR}/besuch-in-der-umgebung` },
			note: 'Überblick des Rundgangs Besuch in der Umgebung.',
			unclear:
				'Die Quelle kennt für diesen Rundgang nur die Überblicksseite, keine Stationsseiten.',
		}
	}

	// "Die Stadtviertel": viertel0 the Zentrum, viertel1-8 the Viertel, viertel9 the Überblick.
	match = /^\/ann\/viertel(\d)\.html$/.exec(source)
	if (match) {
		const n = Number(match[1])
		if (n === 0) {
			return {
				status: 'migrated',
				target: { kind: 'zentrum', id: 'wissensstadt/stadt/zentrum' },
				note: 'Zentrum. Quelle der Steckbrief-Felder des Zentrums (Prozeßansatz, Konzeptionelle Hinweise, Prozeßdokument).',
				unclear: STECKBRIEF_UNCLEAR,
			}
		}
		if (n <= 8) {
			const isWertschoepfung = VIERTEL[n - 1].code === 'wer'
			return {
				status: 'migrated',
				target: { kind: 'viertel', id: viertelId(n - 1) },
				note: 'Quelle der Steckbrief-Felder des Viertels (Prozeßansatz, Konzeptionelle Hinweise, Prozeßdokument).',
				unclear: isWertschoepfung
					? `${STECKBRIEF_UNCLEAR} ${WER_STECKBRIEF_MERGE_UNCLEAR}`
					: STECKBRIEF_UNCLEAR,
			}
		}
		return {
			status: 'migrated',
			target: { kind: 'seite', id: 'wissensstadt/stadt' },
			note: 'Überblick über die Stadtviertel: Startseite des Stadt-Bereichs.',
		}
	}

	// Wertschöpfung: the Mitwirkende overview, the essays and one Aufsatz per bio.
	if (source === '/wer/werist0.html') {
		return {
			status: 'migrated',
			target: { kind: 'seite', id: 'wissensstadt/mitwirkende' },
			note: 'Übersicht der Mitwirkenden, Einstieg in die Bios.',
			unclear: 'Seite „Mitwirkende“ oder Aufsatz des Viertels Wertschöpfung.',
		}
	}
	if (source === '/wer/idee0.html') {
		return {
			status: 'excluded',
			target: null,
			note: 'Die Idee-Seite („Zur Entstehung der Idee der Wissensstadt“) wird in einer eigenen Session gestaltet und übernommen.',
		}
	}
	if (/^\/wer\/(gesch0|arbeit0|plan0)\.html$/.test(source) && sourceFile !== null) {
		return {
			status: 'migrated',
			target: {
				kind: 'aufsatz',
				id: `${AUFSATZ_DIR}/${slugs.claimOnce(sourceFile, 'bibliothek', baseName(sourceFile))}`,
			},
			viertel: 'wissensstadt/stadt/wertschoepfung',
			note: 'Essay des Viertels Wertschöpfung.',
		}
	}
	if (/^\/wer\/[pw][a-z]+\.html$/.test(source) && sourceFile !== null) {
		const title = context.sourceTitle(sourceFile) ?? baseName(sourceFile)
		return {
			status: 'migrated',
			target: {
				kind: 'person',
				id: `${PERSON_DIR}/${slugs.claim('mitwirkende', slugify(title))}`,
			},
			note: 'Bio einer Person oder eines Partners.',
		}
	}

	// The Partner notice of the Xenia event in Erlangen (1997) is an Ereignis of
	// the Chronik, tied to the Thema "Netzwerk der Innovatoren".
	if (source === '/fue/netzw0.html') {
		return {
			status: 'migrated',
			target: { kind: 'ereignis', id: 'wissensstadt/chronik/erlangen-1997' },
			note: 'Xenia-Partner im Netzwerk für Innovatoren: Ereignis Erlangen 1997 der Chronik.',
			unclear:
				'Die Quelle nennt Zeitraum, Ort und Anlass der Veranstaltung ("11.-30. Juni 1997 Heinrich-Lades-Halle Erlangen. Eine Veranstaltung der Siemens AG zur 150-Jahrfeier.") in einem Satz; im Ziel stehen dieselben Angaben strukturiert in den Frontmatter-Feldern zeitraum/ort/veranstalter/anlass, nicht im Textkörper.',
		}
	}

	if (source === '/ins/cebit4.html') {
		return { status: 'excluded', target: null, note: CEBIT_GOLDENES_BUCH_NOTE }
	}
	// The Dossier-Einträge of the Medienspiegel (#233), CeBIT '95 (#235) and
	// Telepolis '95 (#234): one table, ENTRY_GROUPS below.
	for (const group of ENTRY_GROUPS) {
		const slug = group.slugs[source]
		if (slug === undefined) continue
		return {
			status: 'migrated',
			target: { kind: 'dossierEintrag', id: `${group.dossier}/${slug}` },
			note: group.note,
			...(group.unclear[source] === undefined ? {} : { unclear: group.unclear[source] }),
		}
	}
	// /ins/telepol0.html is the Telepolis Dossier's own body.
	if (source === '/ins/telepol0.html') {
		return {
			status: 'migrated',
			target: { kind: 'dossier', id: DOSSIER_TELEPOLIS },
			note: 'Telepolis: Übersichtstext als Dossier „Xenia in Telepolis ’95“.',
			unclear:
				'Die Quelldatei ist die eigene Migrationsübersicht des alten Repos über sein Archiv (Rechtschreib- und [sic]-Konvention, nicht übernommene Seiten, fehlende Bilder) — keine XENIA-Prosa von 1996. Das Dossier beschreibt dieselben Fakten in eigenen Worten, nicht wortgetreu übernommen.',
		}
	}
	// Three /telepol/* pages repeat text already migrated verbatim as a Station
	// of the Rundgang "Erste Annäherung" (#177) and link to that target instead
	// of a second copy.
	if (source in TELEPOLIS_LINKED) {
		return {
			status: 'migrated',
			target: { kind: 'station', id: TELEPOLIS_LINKED[source] },
			note: 'Telepolis: Eintrag im Dossier „Xenia in Telepolis ’95“, verlinkt statt doppelt übernommen.',
			unclear: TELEPOLIS_LINKED_UNCLEAR,
		}
	}
	if (source === '/ins/aufstz0.html') {
		return {
			status: 'migrated',
			target: { kind: 'dossier', id: DOSSIER_PRAESENTATIONEN },
			note: 'Präsentationen: Veröffentlichungsübersicht als Dossier „Präsentationen“.',
			unclear:
				'Ein Dossier listet Einträge ohne eigenen Textkörper; die Volltexte der Quellseiten dürfen weder zusammengeführt noch gekürzt werden.',
		}
	}
	// aufstz24 (issue #232) repeats aufstz15's own body verbatim: the published
	// anthology version (Leitschuh-Fecht/Burmeister 1994) and its own
	// unpublished manuscript — the Dossier „Präsentationen“ already lists both
	// as separate works (Nr. 10/26, the same duplicate „(Volkmann 1994 e)“
	// citation code its own Anm. documents), but one word-for-word identical
	// body is one Aufsatz, not two; linked to aufstz15's own target instead of a
	// second copy, the same TELEPOLIS_LINKED judgement call above
	// (xeniapolis-written-pages.md).
	if (source === '/ins/aufstz24.html' && sourceFile !== null) {
		return {
			status: 'migrated',
			target: { kind: 'aufsatz', id: AUFSTZ24_LINKED },
			viertel: viertelId(3),
			note: 'Präsentationen: Veröffentlichung als Aufsatz, wortgleich mit aufstz15.',
			unclear: AUFSTZ24_UNCLEAR,
		}
	}
	// Aufsätze A (issue #231): ins/aufstz01-11, aufstz13, aufstz14. Aufsätze B
	// (issue #232): aufstz12, 15, 17-21, 23, 25, 26, b1, b2, e5 (16, 22 and 07
	// are gaps in the old site's own numbering, not migration gaps; aufstz24
	// is handled above, aufstz0 further above as the Dossier itself). Any other
	// aufstz page is deferred.
	if (/^\/ins\/aufstz[a-z0-9]+\.html$/.test(source)) {
		// The inventory title of some pages was copied from a neighbour; the source file's own wins.
		const title =
			(sourceFile === null ? undefined : context.sourceTitle(sourceFile)) ?? record.title
		const slug = slugs.claim('bibliothek', slugify(title.replace(/^Aufsätze:\s*/, '')))
		const aufsatz: Target = { kind: 'aufsatz', id: `${AUFSATZ_DIR}/${slug}` }
		const note = 'Präsentationen: Veröffentlichung als Aufsatz.'
		const written = AUFSATZ_WRITTEN.test(source) && sourceFile !== null
		return {
			...(written
				? { status: 'migrated' as const, target: aufsatz, note }
				: deferred(aufsatz.kind, aufsatz.id, note)),
			viertel: viertelId(3),
		}
	}

	// MOSAIK (issue #236): the 17 Bausteine and their Register/Literatur Seiten
	// get their real text now.
	if (/^\/pot\/msk\d+\.html$/.test(source)) {
		const title =
			(sourceFile === null ? undefined : context.sourceTitle(sourceFile)) ??
			afterColon(record.title)
		const slug = slugs.claim('bibliothek', MOSAIK_BAUSTEIN_SLUGS[source] ?? slugify(title))
		return {
			status: 'migrated',
			target: { kind: 'mosaikBaustein', id: `${MOSAIK_DIR}/${slug}` },
			note: 'MOSAIK-Baustein: Text aus XENARIO 64/96 übernommen.',
		}
	}
	if (source === '/pot/inh0.html') {
		return {
			status: 'migrated',
			target: { kind: 'seite', id: 'wissensstadt/bibliothek/mosaik-register' },
			note: 'MOSAIK-Inhaltsverzeichnis als Seite im Bibliothek-Bereich.',
		}
	}
	if (source === '/pot/lit0.html') {
		return {
			status: 'migrated',
			target: { kind: 'seite', id: 'wissensstadt/bibliothek/mosaik-literatur' },
			note: 'MOSAIK-Literaturverzeichnis als Seite im Bibliothek-Bereich.',
		}
	}

	return undefined
}

const STECKBRIEF_UNCLEAR =
	'Eine MDX-Datei trägt die Steckbriefe aller Viertel und des Zentrums; ihre Aufteilung auf die einzelnen Ziele darf den Text nicht verändern.'

// Every Leitthema-Kapitel's own ewelt<n>.html (issue #239, gate strict since):
// a numbered link list to its eigenen Abschnitte (redundant with the target's
// own `abschnittIds` reference, not a second copy of their titles) plus one
// introductory quote that the target carries in its `untertitel` frontmatter
// field, not its body — the source-text gate only reads body, so neither half
// can ever show up there as a match. Kapitel 2 shares one source file across
// all nine of its own targets instead (its own, auto-generated unclear note);
// every other Kapitel gets this one.
const KAPITEL_TOC_UNCLEAR =
	'Die Quelle ist eine nummerierte Linkliste zu den eigenen Abschnitten (redundant mit abschnittIds) plus ein Einleitungszitat, das im Ziel als Frontmatter-Feld untertitel steht, nicht im Textkörper; ein reiner Body-Abgleich kann weder die Linkliste (Navigation) noch das Zitat (Frontmatter) wiederfinden.'

// Wertschöpfung's own Steckbrief-Absatz (#238): "Transfergeschäft" and the
// following "Marktarenen:" trägt im Quelltext kein Satzzeichen und
// verschmilzt im naiven Satztrenner zu einem Lauftext-Satz, den der
// Quelltext so nicht noch einmal bildet; die Wörter selbst stehen
// unverändert im Zieltext (vgl. mar/marstart.html, #238).
const WER_STECKBRIEF_MERGE_UNCLEAR =
	'Die Zeile "Geschäfte: Content-Business, Equipmentgeschäft, Systemgeschäft, Transfergeschäft Marktarenen: …" trägt im Quelltext zwischen "Transfergeschäft" und "Marktarenen:" kein Satzzeichen und verschmilzt im naiven Satztrenner zu einem Lauftext-Satz, den der Quelltext so nicht noch einmal bildet; die Wörter selbst stehen unverändert im Zieltext.'

// Every Viertel-Startseite's own copy ends on the same "Weitere Stadtviertel"
// nav block (#173/#175): a link-only bullet list (already excluded by the
// source gate's own `isNavigationLine`) introduced by one prose sentence the
// gate can't tell from real content on its own. Dropped as page chrome,
// superseded by the real Stadtplan/Ortsleiste navigation (#238).
const WEITERE_STADTVIERTEL_UNCLEAR =
	'Der Navigationsblock "Weitere Stadtviertel" (Linkliste zu den übrigen Vierteln) ist Seitenchrome, ersetzt durch Stadtplan und Ortsleiste (#173/#175); dessen Einleitungssatz "Von hier aus erreichen Sie die übrigen Stadtviertel der Wissensstadt:" ist ein Satz, den die Quellprüfung nicht von Fließtext unterscheiden kann.'

// The six Themenstartseiten whose live.txt companion (#243) carries more
// Fließtext than the old repo's own copy (#241): the extra prose is written
// into the target body (#238); what's left over per page is each one's own
// navigation-only residue, named here so the source gate buckets it under
// Ausnahmen instead of Treffer.
const STARTSEITE_UNCLEAR: Record<string, string> = {
	ann: `${WEITERE_STADTVIERTEL_UNCLEAR} Die Live-Fassung trägt darüber hinaus denselben "Was ist Xenia"/"Was bietet Xenia"-Textblock wie /zen/zenstart.html (dort bereits migriert, #237); eine zweite Kopie auf dieser Seite würde den Inhalt nur duplizieren, darum nicht erneut übernommen.`,
	kon: `${WEITERE_STADTVIERTEL_UNCLEAR} Die Live-Fassung listet zusätzlich eine Gliederung der Themenschwerpunkte als Linkliste zu den Leitthema-Kapiteln – ebenfalls reine Navigation, nicht in den Textkörper übernommen.`,
	ins: `${WEITERE_STADTVIERTEL_UNCLEAR} Die Live-Fassung listet zusätzlich Medienspiegel- und Präsentations-Rubriken (Meilensteine, Zeitungsberichte, Fernsehen und Radio, Internet, Xenia in der Beschreibung, CeBIT, Telepolis) als Linkliste – ebenfalls reine Navigation, nicht in den Textkörper übernommen.`,
	zuk: `${WEITERE_STADTVIERTEL_UNCLEAR} Die Live-Fassung verweist außerdem auf "Das XENIA-System" und "Der Arbeitsprozeß" – laut Kopie nie mit eigenem Inhalt gefüllte Baustelle-Seiten (vgl. deren "Nicht migrierte Unterseiten"), darum nicht übernommen.`,
	wer: `${WEITERE_STADTVIERTEL_UNCLEAR} Die Live-Fassung listet zusätzlich Projektfragen ("Wie entstand Xenia?", "Was ist bisher geschehen?", "Was wird gemacht?", "Wie geht es weiter?", "Wer ist Xenia?") als Linkliste zu anderen Seiten – ebenfalls reine Navigation, nicht in den Textkörper übernommen.`,
	pot: `${WEITERE_STADTVIERTEL_UNCLEAR} Die Live-Fassung listet zusätzlich die MOSAIK-Bausteine als Linkliste und ein Inhaltsverzeichnis der Webseite – ebenfalls reine Navigation, nicht in den Textkörper übernommen.`,
	fue: WEITERE_STADTVIERTEL_UNCLEAR,
	// mar/marstart.html's own copy has no "Weitere Stadtviertel" block and no
	// live.txt companion, but its Perspektive-Satz (#238, ergänzt aus
	// die-stadtviertel-der-wissensstadt.mdx) trägt kein eigenes Satzzeichen
	// und verschmilzt im naiven Satztrenner mit der folgenden Linkliste
	// "Kontakte und Begegnung" zu einem Lauftext-Satz, den der Quelltext so
	// nicht noch einmal bildet — die Wörter selbst stehen unverändert im
	// Zieltext, nur der Satztrenner findet die Grenze nicht wieder.
	mar: 'Die ergänzte Perspektive-Zeile ("Netzwerk kooperierender Einheiten einer sich entfaltenden Informationsindustrie") trägt im Quelltext kein Satzzeichen und verschmilzt mit der folgenden Linkliste "Kontakte und Begegnung" zu einem Lauftext-Satz, den der naive Satztrenner nicht wortgleich wiederfindet; die Wörter selbst stehen unverändert im Zieltext.',
}
// The Aufsätze whose source file is written (see the branch in decideContent).
const AUFSATZ_WRITTEN = /^\/ins\/aufstz(0[1-6]|0[89]|1[0-5]|1[7-9]|2[01]|23|2[56]|b[12]|e5)\.html$/

// aufstz24 (issue #232) links to aufstz15's own, already-claimed target
// instead of claiming a second one — the same fixed-target idiom
// TELEPOLIS_LINKED above uses.
const AUFSTZ24_LINKED = `${AUFSATZ_DIR}/die-wiederbelebung-der-polis-unternehmen-buerger-und-kommunen-im-gemeinsamen-diskurs`
const AUFSTZ24_UNCLEAR =
	'aufstz24 und aufstz15 sind textlich wortgleich (gleiche Satzzahl, byte-gleicher Textkörper bis auf Titel/Beschreibung): die veröffentlichte Fassung und ihr unveröffentlichtes Manuskript. Kein zweiter Textkörper.'

// Telepolis '95 (issue #234): three /telepol/* pages repeat text already
// migrated verbatim as a Station of the Rundgang "Erste Annäherung" (#177) —
// the exhibition's own leitbild/skizze/netzwerk pages, not a fourth copy.
const TELEPOLIS_LINKED: Record<string, string> = {
	'/telepol/leitbild.htm': `${RUNDGAENGE_DIR}/erste-annaeherung/aufbruch-zum-kontinent-der-loesungen`,
	'/telepol/skizze.htm': `${RUNDGAENGE_DIR}/erste-annaeherung/kondratieffs-zyklen`,
	'/telepol/netzwerk.htm': `${RUNDGAENGE_DIR}/erste-annaeherung/netzwerk-der-wissensstaedte`,
}
const TELEPOLIS_LINKED_UNCLEAR =
	'Der Quelltext trägt eigene [sic]-Marken, Fußnotenziffern und Großschreibung „XENIA“, die die bereits migrierte Station des Rundgangs nicht wiederholt (#177); kein zweiter Textkörper.'
// The real, written Dossier-Eintrag pages (issue #234): every other
// /telepol/*.htm page, named after the slug its pre-existing scaffold (#230)
// already uses — fixed by the content tree, not derived from the source's
// own file or title.
const TELEPOLIS_SLUGS: Record<string, string> = {
	'/telepol/1.htm': 'nachbildungen-von-gestalten',
	'/telepol/2.htm': 'flaechenhafte-darstellungen',
	'/telepol/3.htm': 'referentielle-strukturierungen',
	'/telepol/4.htm': 'behaelterartige-anordnungsformen',
	'/telepol/5.htm': 'aussenarchitektur',
	'/telepol/6.htm': 'bauliche-ensembles',
	'/telepol/7.htm': 'strassen-und-plaetze',
	'/telepol/8.htm': 'landschaften-und-parkanlagen',
	'/telepol/9.htm': 'kontextfirmament',
	'/telepol/10.htm': 'abstrakte-gestaltgebung',
	'/telepol/11.htm': 'abstrakte-vernetzung',
	'/telepol/12.htm': 'abstrakte-ensembles',
	'/telepol/wissensa.htm': 'wissensarchitekturen',
	'/telepol/schwer1.htm': 'xenia-wissensstadt',
	'/telepol/schwer2.htm': 'netzwerk-der-innovatoren',
	'/telepol/schwer3.htm': 'staedte-des-wissens',
	'/telepol/schwer4.htm': 'wiederbelebung-der-polis',
	'/telepol/schwer5.htm': 'gestaltungsfelder',
	'/telepol/schwer6.htm': 'leitvorhaben-und-projekte',
	'/telepol/schwer7.htm': 'ressourcen-der-zukunftsgestaltung',
	'/telepol/schwer8.htm': 'unternehmerische-herausforderungen',
	'/telepol/schwer9.htm': 'arbeiten-im-atelier',
	'/telepol/schwerpu.htm': 'themenschwerpunkte',
	'/telepol/innovato.htm': 'netzwerk-fuer-innovatoren',
	'/telepol/buch.htm': 'gaestebuch',
	'/telepol/history.htm': 'projekthistorie',
	'/telepol/partner.htm': 'kooperationspartner',
	'/telepol/publikat.htm': 'publikationen',
	'/telepol/messe.htm': 'platz-der-zukunft',
	'/telepol/mr2.htm': 'besucher-chancen-2000',
	'/telepol/mr3.htm': 'franz-alt',
	'/telepol/mr4.htm': 'rita-suessmuth',
	'/telepol/mr5.htm': 'ruettgers',
	'/telepol/mr6.htm': 'willy-leonhard',
	'/telepol/mr7.htm': 'mediencafe-halle-15',
	'/telepol/mr8.htm': 'chinesische-wissenschaftsdelegation',
	'/telepol/mr9.htm': 'ensemble-der-medien',
	'/telepol/mr10.htm': 'braess',
	'/telepol/mr11.htm': 'hiltrud-schroeder',
	'/telepol/mr12.htm': 'eckhart-bartels',
	'/telepol/mr13.htm': 'junge-besucher',
	'/telepol/mr14.htm': 'engelbert-und-volkmann',
	'/telepol/mr15.htm': 'messeigel',
	'/telepol/ann.htm': 'stadtviertel-annaeherung',
	'/telepol/fue.htm': 'stadtviertel-fuehrung',
	'/telepol/ins.htm': 'stadtviertel-inszenierung',
	'/telepol/kon.htm': 'stadtviertel-kontext',
	'/telepol/koo.htm': 'stadtviertel-kooperation',
	'/telepol/res.htm': 'stadtviertel-ressourcen',
	'/telepol/wer.htm': 'stadtviertel-wertschoepfung',
	'/telepol/zen.htm': 'stadtviertel-zentrum',
	'/telepol/zuk.htm': 'stadtviertel-zukunft',
	'/telepol/atelier.htm': 'atelier-fuer-innovatoren',
	'/telepol/kulturen.htm': 'kulturen-des-wissens',
	'/telepol/xeniaueb.htm': 'uebersicht',
	'/telepol/xenia.htm': 'willkommen',
	'/telepol/wissenss.htm': 'wissensstadt-am-wege-zur-informationsgesellschaft',
}

// Every /telepol/*.htm page whose source file carries its own `<Illu>`/
// `<Slide>` Inhaltsbild: a Dossier-Eintrag embeds an existing image as a
// plain markdown image, never the `<Illu>`/`<Slide>` component, so the
// import line is always dropped — `atelier.htm` and `3.htm` reuse an already
// migrated registry asset (`illustration-ateliers-fuer-innovatoren`,
// `kondratieffs-zyklen`) as that plain image; every other page's slug is
// telepolis-only, and neither the old illustration registry nor its binary
// assets are mounted in this sandbox, so the tag itself is dropped too,
// rather than guessed at.
const TELEPOLIS_ILLU_DROPPED = [
	'/telepol/atelier.htm',
	'/telepol/3.htm',
	'/telepol/4.htm',
	'/telepol/5.htm',
	'/telepol/6.htm',
	'/telepol/7.htm',
	'/telepol/8.htm',
	'/telepol/9.htm',
	'/telepol/10.htm',
	'/telepol/11.htm',
	'/telepol/12.htm',
	'/telepol/wissensa.htm',
	'/telepol/messe.htm',
	'/telepol/mr2.htm',
	'/telepol/mr4.htm',
	'/telepol/mr5.htm',
	'/telepol/mr6.htm',
	'/telepol/mr7.htm',
	'/telepol/mr8.htm',
	'/telepol/mr9.htm',
	'/telepol/mr10.htm',
	'/telepol/mr11.htm',
	'/telepol/mr13.htm',
	'/telepol/mr14.htm',
	'/telepol/mr15.htm',
	'/telepol/ann.htm',
	'/telepol/fue.htm',
	'/telepol/ins.htm',
	'/telepol/kon.htm',
	'/telepol/koo.htm',
	'/telepol/res.htm',
	'/telepol/wer.htm',
	'/telepol/zen.htm',
	'/telepol/zuk.htm',
	'/telepol/kulturen.htm',
	'/telepol/schwerpu.htm',
	'/telepol/xeniaueb.htm',
	'/telepol/xenia.htm',
	'/telepol/wissenss.htm',
]
const TELEPOLIS_ILLU_UNCLEAR =
	'Die Quelle bindet ihr Inhaltsbild über `<Illu>`/`<Slide>` ein; ein Dossier-Eintrag bettet ein vorhandenes Bild stattdessen als einfaches Markdown-Bild ein, Import-Zeile und Tag entfallen ersatzlos. Zwei Seiten (`atelier.htm`, `3.htm`) behalten so ihr Bild unter neuem Namen; für die übrigen liegt der nur für Telepolis vergebene Registry-Slug weder in der alten Illustrations-Registry noch als Bilddatei in dieser Sandbox vor, darum entfällt dort auch das Bild selbst.'
// A note about the old source itself, not XENIA prose from 1996: left out of
// the body. The tail every such Telepolis/CeBIT note shares.
const ALTE_QUELLE = 'ein Hinweis auf die alte Quelle selbst, keine XENIA-Prosa von 1996'
// `/telepol/1.htm`, `2.htm`, `mr3.htm` (Franz Alt) und `mr12.htm` (Eckhart
// Bartels) tragen in der Quelle selbst den Hinweis, dass ihr Bild
// (`wissenbi/bild01.gif`, `wissenbi/bild02.gif`, `mrbilder/alt.gif`,
// `mrbilder/bartels.gif`) auf xeniapolis.de nicht abrufbar ist; das Dossier
// nennt alle vier Bilder bereits in seiner `index.mdx`.
const TELEPOLIS_BILD_FEHLT = [
	'/telepol/1.htm',
	'/telepol/2.htm',
	'/telepol/mr3.htm',
	'/telepol/mr12.htm',
]
const TELEPOLIS_BILD_UNCLEAR =
	'Die Quelle vermerkt selbst, dass ihr Bild auf xeniapolis.de nicht abrufbar ist; dieser Hinweis auf die alte Quelle selbst ist keine XENIA-Prosa von 1996 und wird nicht in den Textkörper übernommen (das Dossier nennt das fehlende Bild bereits in seiner eigenen Übersicht).'
// `/telepol/koo.htm` trägt neben dem generischen Illu-Lücke-Hinweis eine
// zweite Migrationsnotiz: Die Quelle vermerkt, dass sie an dieser Stelle
// dasselbe Bild zeigt wie die Seite zum Stadtviertel der Kontexte.
const TELEPOLIS_KOOPERATION_UNCLEAR = `${TELEPOLIS_ILLU_UNCLEAR} Die Quelle vermerkt zudem, dass sie an dieser Stelle dasselbe Bild zeigt wie die Seite zum Stadtviertel der Kontexte — ebenfalls ${ALTE_QUELLE}, darum ebenfalls nicht in den Textkörper übernommen.`

// CeBIT '95 (issue #235): the /ins/cebit*.html pages that carry text. cebit0,
// cebit1, cebit2 and cebit5 are folders issue #230 scaffolded; cebit3 ("Stimmen
// zu Xenia") never got one, so this is the first row that names it. cebit4 is
// excluded (CEBIT_GOLDENES_BUCH_NOTE).
const CEBIT_SOURCES = [0, 1, 2, 3, 5].map((n) => `/ins/cebit${n}.html`)
// "Das Goldene Buch der Stadt Xenia" besteht ausschließlich aus sieben
// `<Illu>`-Bildern ohne eigenen Text. Die Bilder-Richtlinie lässt sie
// entfallen, die Seite bliebe leer (issue #246).
const CEBIT_GOLDENES_BUCH_NOTE =
	'Die Quelle besteht ausschließlich aus sieben `<Illu>`-Bildern ohne eigenen Text; die Bilder-Richtlinie lässt sie entfallen, eine Seite ohne Inhalt wird nicht angelegt.'
// Every one of the six pages binds its own Inhaltsbild(er) via `<Illu>`; none
// of their `cebit95-*` registry slugs is migrated anywhere else in this repo,
// and neither the old illustration registry nor its binary assets are mounted
// in this sandbox — import line and every tag are dropped rather than guessed
// at.
const CEBIT_ILLU_UNCLEAR =
	'Die Quelle bindet ihr(e) Inhaltsbild(er) über `<Illu>` ein; weder die alte Illustrations-Registry noch ihre Bilddateien liegen in dieser Sandbox vor, darum entfallen Import-Zeile und Tag(s) ersatzlos.'
const CEBIT_UNCLEAR: Record<string, string> = {
	...noteFor(CEBIT_SOURCES, CEBIT_ILLU_UNCLEAR),
	// Two Linklisten zu den übrigen fünf Seiten dieser Gruppe: reine Navigation,
	// derselbe "Weitere Stadtviertel"-Verzicht wie bei den Viertel-Startseiten
	// (#173/#175).
	'/ins/cebit0.html': `${CEBIT_ILLU_UNCLEAR} Die Quelle listet zudem zwei Linklisten zu den übrigen fünf Seiten dieser Gruppe — reine Navigation, keine eigene Prosa, darum ebenfalls nicht übernommen.`,
	// Zwei Stellen, an denen die Quelle selbst vermerkt, dass das Bild nicht
	// mehr abrufbar ist.
	'/ins/cebit2.html': `${CEBIT_ILLU_UNCLEAR} Die Quelle vermerkt an zwei Stellen zudem selbst, dass das jeweilige Bild in der Quelle nicht mehr abrufbar ist — ${ALTE_QUELLE}, darum ebenfalls nicht übernommen.`,
}

// The Medienspiegel (issue #233): the 26 pages meilen0, zeitun0 (the
// Medienspiegel's own overview sections), zeitun01-25 (zeitun07a instead of
// zeitun07, zeitun14/16/17 never existed as their own pages), radio0 and web0,
// each a Dossier-Eintrag named after its old URL's own basename. Two of the
// Zeitungsartikel whose source file carries a unique `<Illu>` Inhaltsbild
// (zeitun18's two images, zeitun21's one) use registry slugs that aren't
// migrated anywhere else, and the old registry and its binary assets aren't
// mounted in this sandbox, so their tag and import line are dropped.
const MEDIENSPIEGEL_PAGES = [
	'meilen0',
	'zeitun0',
	'zeitun01',
	'zeitun02',
	'zeitun03',
	'zeitun04',
	'zeitun05',
	'zeitun06',
	'zeitun07a',
	'zeitun08',
	'zeitun09',
	'zeitun10',
	'zeitun11',
	'zeitun12',
	'zeitun13',
	'zeitun15',
	'zeitun18',
	'zeitun19',
	'zeitun20',
	'zeitun21',
	'zeitun22',
	'zeitun23',
	'zeitun24',
	'zeitun25',
	'radio0',
	'web0',
]
const MEDIENSPIEGEL_SOURCES = MEDIENSPIEGEL_PAGES.map((page) => `/ins/${page}.html`)
const ZEITUNGEN_ILLU_UNCLEAR =
	'Die Quelle bindet ein eigenes `<Illu>`-Inhaltsbild ein; weder die alte Illustrations-Registry noch ihre Bilddateien liegen in dieser Sandbox vor (anders als der Text, #241), darum nicht übernommen.'

// The three Dossiers whose Einträge are written from source pages. `slugs`
// names a source page's Eintrag, `unclear` the pages whose note says what the
// body leaves out; a page with no `unclear` entry has no exception.
interface EntryGroup {
	dossier: string
	note: string
	slugs: Readonly<Record<string, string>>
	unclear: Readonly<Record<string, string>>
}

// The page name of a source path, without folder and extension: `cebit3`.
function pageName(source: string): string {
	return source.replace(/^.*\//, '').replace(/\.html?$/, '')
}

// One note for every listed source page.
function noteFor(sources: readonly string[], note: string): Record<string, string> {
	return Object.fromEntries(sources.map((source) => [source, note]))
}

const ENTRY_GROUPS: readonly EntryGroup[] = [
	{
		dossier: DOSSIER_PRESSE,
		note: 'Medienspiegel: Eintrag im Dossier „Xenia im Spiegel der Presse“.',
		slugs: Object.fromEntries(MEDIENSPIEGEL_SOURCES.map((source) => [source, pageName(source)])),
		unclear: noteFor(['/ins/zeitun18.html', '/ins/zeitun21.html'], ZEITUNGEN_ILLU_UNCLEAR),
	},
	{
		dossier: DOSSIER_CEBIT,
		note: 'Präsentation CeBIT ’95: Eintrag im Dossier „Xenia auf der CeBIT ’95“.',
		slugs: Object.fromEntries(CEBIT_SOURCES.map((source) => [source, pageName(source)])),
		unclear: CEBIT_UNCLEAR,
	},
	{
		dossier: DOSSIER_TELEPOLIS,
		note: 'Telepolis: Eintrag im Dossier „Xenia in Telepolis ’95“.',
		slugs: TELEPOLIS_SLUGS,
		unclear: {
			...noteFor(TELEPOLIS_ILLU_DROPPED, TELEPOLIS_ILLU_UNCLEAR),
			...noteFor(TELEPOLIS_BILD_FEHLT, TELEPOLIS_BILD_UNCLEAR),
			'/telepol/koo.htm': TELEPOLIS_KOOPERATION_UNCLEAR,
		},
	},
]

function deferred(kind: ContentKind, id: string, note: string): Decision {
	return {
		status: 'deferred',
		target: { kind, id },
		note: `Zielvorschlag: ${kind} ${id}. ${note}`,
	}
}

// A source file that feeds several different targets (chapter 2, the tours, the
// Viertel Steckbriefe) can't be imported as one document per target without
// splitting it, which the Verbatim rule forbids unless the editor decides how.
function flagSharedFiles(rows: Row[]): Row[] {
	const targetsByFile = new Map<string, Set<string>>()
	for (const row of rows) {
		if (row.status !== 'migrated' || row.sourceFile === null || row.target === null) continue
		const targets = targetsByFile.get(row.sourceFile) ?? new Set()
		targets.add(row.target.id)
		targetsByFile.set(row.sourceFile, targets)
	}

	return rows.map((row) => {
		const shared = row.sourceFile === null ? undefined : targetsByFile.get(row.sourceFile)
		if (row.unclear !== null || shared === undefined || shared.size < 2) return row
		return {
			...row,
			unclear: `${row.sourceFile} fasst ${shared.size} Ziel-Dokumente in einer Datei zusammen; die Aufteilung darf den Text nicht verändern.`,
		}
	})
}

// Source sentences the target leaves out for a reason its row's note gives,
// named one by one (issue #245): the gate lets a note excuse only the sentences
// it quotes, never the whole page. Each entry is appended to the row's
// `unclear` note as `<intro> »<sentence>« …`.
const NOT_CARRIED: Record<string, { intro: string; sentences: readonly string[] }> = {
	'/ins/cebit0.html': {
		intro:
			'Die beiden Linklisten am Ende tragen je Eintrag einen Teaser; Linkliste und Teaser sind Navigation und stehen nicht im Textkörper. Die Teaser einzeln:',
		sentences: [
			'- Die Stadt als Schaufenster — Die komplexer werdende Welt in der vertrauten Struktur der Stadt - Die Zyklen des Kondratieff — An der Schwelle zum Informationszeitalter: Epochale Herausforderungen - neue Lösungen!',
			'- Ateliers für Innovatoren — Neues Denken in kommunikativen Architekturen - Das Ensemble der Medien — Zukunft gestalten.',
			'Die Integration der Medien-, Informations- und Kommunikationstechnik nutzen - Kulturen des Wissens — Die Welt der Zukunft in aktuellen und virtuellen Realitäten erleben!',
			'Eine interaktive Gestaltung des Medieninstituts Berlin.',
			'- Impressionen von der Messe — Atmosphähre [sic] und Menschen in einer Stätte der Begegnung - Stimmen zu Xenia — Reaktionen der Presse auf die Ausstellung.',
			'- Das Goldene Buch der Stadt Xenia — Erste Einträge in das Gästebuch der Wissensstadt - Rückblick auf die Ausstellung — Eine Dokumentaion [sic] der Austellung [sic] als Beiblatt zur Informationsschrift "ZFE-aktuell" der Siemens AG',
		],
	},
	'/ins/cebit2.html': {
		intro: 'Der Hinweis der Quelle auf ihr nicht mehr abrufbares Bild lautet:',
		sentences: [
			'Die Abbildung ist in der Quelle nicht mehr abrufbar.',
			'Die Abbildung ist in der Quelle nicht mehr abrufbar.',
		],
	},
	'/ins/insstart.html': {
		intro:
			'Der Hinweis der Quellkopie auf die ins Archiv migrierten Präsentationen ist ein Vermerk der Migration, keine XENIA-Prosa von 1996; die Rubrikenliste mit ihren Teasern ist Navigation. Beides steht nicht im Textkörper, einzeln:',
		sentences: [
			'Die Präsentationen von Xenia (u.',
			'html verwies, sind als datiertes Quellmaterial (rund um den öffentlichen Durchbruch 1995/96, mit Medienspiegel-Belegen von 1991 bis 1997) in xeniapolis/archiv/ migriert, nicht hier im laufenden Stadtviertel.',
			'Mit Unterstützung der Medien, durch Vorträge, Korrespondenzen und Kontakte hat sich ein Prozeß entfaltet, in dem mehr und mehr Interessenten einbezogen werden: Meilensteine Langsame, aber stetige Schritte zur öffentlichen Präsentation Zeitungsberichte Xenia im Spiegel der Presse.',
			'Fernsehen und Radio Berichte über Xenia in Fernsehen und Radio Internet Webseiten, die sich auf die Wissenstadt beziehen Xenia in der Beschreibung Veröffentlichungen von Dr.',
			'Helmut Volkmann zum Themenkreis "Die Wiederbelebung der Polis mit den Städten des Wissens als Stätten der Begegnung" Xenia auf der CeBIT\'95 Ausstellung zum Thema "Städte des Wissens als Stätten der Begegnung" im Rahmen der Ausstellung "Chancen 2000 - Computer, Kommunikation und Umwelt" in Halle 15 auf der CeBIT \'95 Xenia in Telepolis Eine erste vernetzte Repäsentation [sic] der Wissensstadt im Rahmen von "Telepolis - Ausstellung und Symposium über die interaktive und vernetzte Stadt" in Luxemburg.',
		],
	},
	'/ins/telepol0.html': {
		intro:
			'Die Quelldatei besteht ganz aus diesen Sätzen, einer Beschreibung der Migration; keiner davon ist XENIA-Prosa von 1996, keiner steht wortgleich im Dossier:',
		sentences: [
			'1995 präsentierte sich Xenia in Telepolis - Ausstellung und Symposium über die interaktive und vernetzte Stadt in Luxemburg mit einer ersten vernetzten Repräsentation der Wissensstadt.',
			'de/telepol/ liegt ein eigener Seitenbaum, dessen Startseite mit dem Satz "...',
			'zu Gast bei Telepolis" grüßt.',
			'Er enthält Leitbild, Themenschwerpunkte, Wissensarchitekturen, die neun Stadtviertel, Projekthistorie und Messerückblick.',
			"Die Projekthistorie reicht bis zur CeBit home '96 im August 1996 und blickt auf die EXPO 2000 voraus.",
			'Die Seiten sind wörtlich übernommen, mit der Rechtschreibung der Vorlage (etwa "muß").',
			'Offensichtliche Fehler der Vorlage bleiben stehen und sind mit [sic] markiert.',
			'- Willkommen bei Xenia: die Startseite mit dem Telepolis-Gruß.',
			'- Übersicht: das Menü mit den neun Einstiegen.',
			'- XENIA, Wissensstadt am Wege zur Informationsgesellschaft: Ansatz und Stadtplan der Wissensstadt.',
			'- Netzwerk für Innovatoren: Projekthistorie, Messerückblick, Publikationen, Kooperationspartner und Gästebuch.',
			'- Das Netzwerk der Städte des Wissens: Xenia als Lern-, Werk- und Handelsstadt.',
			'- Das Leitbild: die Wiederbelebung der Polis: der Dialog zur Illustration "Aufbruch zum Kontinent der Lösungen".',
			'- Themenschwerpunkte: neun Schwerpunkte der Zukunftsgestaltung.',
			'- Wissensarchitekturen: zwölf Formen, Wissen anschaulich zu gestalten.',
			'- Kulturen des Wissens: die Computeranimation des MedienInstituts Berlin.',
			'- Eine programmatische Skizzierung der Informationsgesellschaft: Kondratieffs Zyklen und acht Thesen.',
			'- Atelier für Innovatoren: die Stätte der Begegnung für Innovatoren.',
			'- Die neun Stadtviertel: Annäherung, Kooperation, Kontext, Inszenierung, Zukunft, Wertschöpfung, Ressourcen, Führung und Zentrum.',
			'Von der Quelle fehlen die Seiten unter ~mib/agora/ ("Von der Agora zu Xenia") und die Detailseiten der Stadtviertel unter telepol/Stadtv/.',
			'de mit 404.',
			'gif) sind dort ebenfalls nicht mehr abrufbar; die betroffenen Seiten vermerken das.',
		],
	},
	'/kon/ewelt6.html': {
		intro:
			'Die Zeile über der Linkliste nennt das Viertel des Kapitels; im Ziel steht es als Frontmatter-Feld viertelId, die Zeile lautet:',
		sentences: ['Stadtviertel der Wertschöpfung'],
	},
	'/kon/ewelt7.html': {
		intro:
			'Die Zeile über der Linkliste nennt das Viertel des Kapitels; im Ziel steht es als Frontmatter-Feld viertelId, die Zeile lautet:',
		sentences: ['Stadtviertel der Potentiale'],
	},
	'/kon/ewelt8.html': {
		intro:
			'Die Zeile über der Linkliste nennt das Viertel des Kapitels; im Ziel steht es als Frontmatter-Feld viertelId, die Zeile lautet:',
		sentences: ['Stadtviertel der Führung'],
	},
	'/kon/konstart.html': {
		intro:
			'Die Gliederung der Themenschwerpunkte ist eine reine Linkliste auf die Kapitel des Leitthemas und steht nicht im Textkörper:',
		sentences: [
			'- Einstimmung zur Zukunftsgestaltung - Konstellationen beim Übergang zur Informationsgesellschaft - "Eine Welt" im Wandel - Die Wiederbelebung der Polis - Wandel: Chaos und Chance - XENIA-Konzept und Atelier für Innovatoren - Xenia, selbst eine fundamentale Innovation - Perspektiven für ein Netzwerk Nichts bewirkt mehr als menschliche Begegnung!',
		],
	},
	'/pot/potstart.html': {
		intro:
			'Das Inhaltsverzeichnis der Webseite samt Vorspann ist reine Navigation und steht nicht im Textkörper:',
		sentences: [
			"Innovationsmanagement Methodik Wagnis-Ideen Lernen Ateliers für Innovatoren Kondrantieff's [sic] Zyklen Lebensqualität Gesellschaft Gruppe Fokus und Kontext Technologien Urbanität Polis Leitbild SATORI Wissensstadt Erfinderunternehmer Bausteine einer Idee Xenia, die Wissensstadt am Wege zur Informationsgesellschaft, repräsentiert mit seinen aufbereiteten Wissensbausteinen zu Themen und Methoden, teilweise klassisch textuell und graphisch, teilweise in urbanem Ambiente hergerichtet, ein kollektiv-kulturelles Gedächtnis.",
			'Eine alphabetisch geordnete Übersicht über diese Webseite.',
		],
	},
	'/telepol/koo.htm': {
		intro: 'Der Vermerk der Quelle zum Bild lautet:',
		sentences: [
			'Die Quellseite zeigt an dieser Stelle dasselbe Bild wie die Seite zum Stadtviertel der Kontexte.',
		],
	},
	'/telepol/leitbild.htm': {
		intro:
			'Die Station korrigiert die Tippfehler und die Zeichensetzung der Quelle; die Sätze mit ihrer Fassung einzeln:',
		sentences: [
			'Dort werden sie weitere Rettungshilfen finden: den Aufklärer, den Satelliten zum Empfang weicher Signale , alles Hilfen, um den Kontinent der Lösungen zu entdecken.',
			'Es kommt ein bichen [sic] auf deren persönliche Veranlagung an."',
			'"Wie meint Ihr dasß [sic]" fragte der andere.',
			'Und der erste fuhr fort: "Möglicherweise sind Kinder die ersten G Gründer [sic] der Wissensstädte, weil sie die Erwachsenen, die ihr Wissen anhäufen und in sinnentleerten Zusammenhängen artikulieren , nicht mehr verstehen.',
		],
	},
	'/telepol/skizze.htm': {
		intro:
			'Die Station setzt Überschriften und Schreibweise der Quelle anders; die betroffenen Sätze einzeln:',
		sentences: [
			'Kondratieff´s Zyklen Die besondere Herausforderung der reichen entwickelten Industriegesellschaften ist, daß die 90er Jahre Wirtschaft und Politik mit einer Zäsur konfrontieren, die sich in der langfristigen industrielien [sic] Entwicklung durch die Kondratieff-Zyklen charakterisieren läßt.',
			'Programmatische Skizzierung Die entwickelten Industriegesellschaften müssen etwas völlig Neues wagen.',
		],
	},
	'/wer/werstart.html': {
		intro:
			'Die Projektfragen und ihre Teaser sind eine Linkliste zu anderen Seiten und stehen nicht im Textkörper, einzeln:',
		sentences: [
			'Zur Enstehung [sic] der Idee von der Wissensstadt Was ist bisher geschehen?',
			'Eine kleine Projektgeschichte zur Idee und Arbeit an Xenia Was wird gemacht?',
			'Aktuelle Arbeiten zur Wissenstadt in der Zentralabteilung Forschung und Entwicklung der Siemens AG Wie geht es weiter?',
			'Ziele, Pläne und Vorhaben für die Wissensstadt Wer ist Xenia?',
			'Mitwirkende und Partner',
		],
	},
	'/zuk/zukstart.html': {
		intro:
			'Der Vermerk der Quellkopie zu den nicht migrierten Seiten ist ein Hinweis der Migration, die Teaser der beiden Links sind Navigation; beides steht nicht im Textkörper, einzeln:',
		sentences: [
			'html verwies auf zwei vertiefende Seiten, "Das XENIA-System" und "Der Arbeitsprozeß".',
			'html hinterlegt — die geteilte "Baustelle"-Platzhalterseite ohne eigenen Inhalt — und sind daher nicht migriert.',
			'Einführung zur Anwendung und Nutzung der XENIA-Systematik für vernetztes Arbeiten von Großgruppen zu einer Thematik in einem Atelier für Innovatoren Eine Skizzierung der XENIA-Prozeß-Dynamik und des Arbeitsablaufs nach dem SATORI-Prinzip innerhalb des XENIA-Systems',
		],
	},
}

function nameNotCarriedSentences(rows: Row[]): Row[] {
	return rows.map((row) => {
		const named = NOT_CARRIED[row.source]
		if (named === undefined) return row
		const quoted = named.sentences.map((sentence) => `»${sentence}«`).join(' ')
		return { ...row, unclear: `${row.unclear ?? ''} ${named.intro} ${quoted}`.trim() }
	})
}

// Rundgänge and Kapitel that have Stationen or Abschnitte but no source page of
// their own: their intro text has no origin in the inventory.
export function parentsWithoutSource(rows: readonly Row[]): string[] {
	const present = new Set(rows.flatMap((row) => (row.target === null ? [] : [row.target.id])))
	const parents = new Set<string>()
	for (const row of rows) {
		if (row.target?.kind === 'station' || row.target?.kind === 'abschnitt') {
			parents.add(row.target.id.replace(/\/[^/]+$/, ''))
		}
	}
	return [...parents].filter((id) => !present.has(id)).sort()
}

// The target kind must be what the real location rules derive from the target
// ID, so a table row can never promise a document the content loader would read
// as another type.
export function kindMismatches(rows: readonly Row[]): string[] {
	const problems: string[] = []
	for (const row of rows) {
		if (row.target === null) continue
		const derived = kindOfPath(`${row.target.id}/index.mdx`)
		if (derived !== row.target.kind) {
			problems.push(
				`${row.source}: ${row.target.id} ist ${derived}, die Tabelle sagt ${row.target.kind}`,
			)
		}
	}
	return problems
}
