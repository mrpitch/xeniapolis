// The field name when a problem isn't tied to one frontmatter key: invalid
// YAML, or a schema issue with no path of its own.
export const FRONTMATTER_FIELD = '(frontmatter)'

// The field name when a meta.json problem isn't tied to one listed ID: invalid
// JSON, or a schema issue with no path of its own.
export const META_FIELD = '(meta)'

// The site data file, named by every problem in it.
export const SITE_FILE_NAME = 'site.json'

// The field name when the site data file's problem isn't tied to one key:
// invalid JSON, or a schema issue with no path of its own.
export const SITE_FIELD = '(site)'

// The field name when a Menu file's problem isn't tied to one entry's ID:
// invalid JSON, or a schema issue with no path of its own. An entry whose ID
// has no matching Seite instead names that ID directly (issue #27).
export const MENU_FIELD = '(menu)'

// The field name when no published Seite can be the root Seite: neither the one
// at `/` nor the one at the top folder of the Wissensstadt (issue #331).
export const ROOT_SEITE_FIELD = '(root-seite)'

// The field name when an area folder of the Wissensstadt sits outside its
// Strang (issue #302). The error's `file` is that folder.
export const AREA_FOLDER_FIELD = '(area-folder)'

// The field name when the Zentrum document's problem isn't tied to one
// frontmatter key: the file is missing, or a schema issue with no path of its
// own (issue #28).
export const ZENTRUM_FIELD = '(zentrum)'

// The field name when the Viertel order file's (wissensstadt/stadt/meta.json) problem
// isn't tied to one listed ID: the file is missing, invalid JSON, or a schema
// issue with no path of its own. A listed ID with no matching Viertel, or a
// Viertel missing from the list, instead names that ID directly, the same way
// every other meta.json does (issue #28).
export const VIERTEL_ORDER_FIELD = '(viertel-order)'

// The field name when a body's problem isn't a frontmatter key at all: a
// relative image a body references (markdown image syntax) doesn't exist
// next to the document (issue #35). A content-referencing component's own
// unknown-ID prop instead names that prop directly (e.g. `ViertelTeaser.id`),
// the same way a frontmatter reference field names itself.
export const BODY_IMAGE_FIELD = '(body-image)'

// The field name when a Kapitel's own Abschnitt order file (its meta.json,
// issue #30) isn't tied to one listed ID: the file is missing, invalid JSON,
// or a schema issue with no path of its own. A listed ID with no matching
// Abschnitt, or an Abschnitt missing from the list, instead names that ID
// directly, the same way the Viertel order file does.
export const ABSCHNITT_ORDER_FIELD = '(abschnitt-order)'

// The field name when a Rundgang's own Station order file (its meta.json,
// issue #32) isn't tied to one listed ID: the file is missing, invalid JSON,
// or a schema issue with no path of its own. A listed ID with no matching
// Station, or a Station missing from the list, instead names that ID
// directly, the same way the Abschnitt order file does.
export const STATION_ORDER_FIELD = '(station-order)'

// The field name when the Rundgang order file (wissensstadt/rundgaenge/meta.json, issue
// #116) isn't tied to one listed ID: the file is missing, invalid JSON, or a
// schema issue with no path of its own. A listed ID with no matching
// Rundgang, or a Rundgang missing from the list, instead names that ID
// directly, the same way the Viertel order file does.
export const RUNDGANG_ORDER_FIELD = '(rundgang-order)'

// The field name when a Dossier order file's (wissensstadt/bibliothek/dossiers/meta.json,
// issue #184) problem isn't tied to one listed ID: invalid JSON, or a schema
// issue with no path of its own. A listed ID with no matching Dossier, or a
// Dossier missing from the list, instead names that ID directly, the same
// way the Viertel order file does. Unlike the Viertel order file, this one is
// optional (loader.ts's loadOptionalOrder): a Dossier's number falls back to
// the loader's own read order when no meta.json sets one.
export const DOSSIER_ORDER_FIELD = '(dossier-order)'

// The field name when a Dossier's own Dossier-Eintrag order file's problem
// (its meta.json, issue #230) isn't tied to one listed ID: invalid JSON, or
// a schema issue with no path of its own. A listed ID with no matching
// Dossier-Eintrag, or one missing from the list, instead names that ID
// directly, the same way the Station order file does. Optional
// (loader.ts's loadOptionalOrder), the same fallback the Dossier order file
// itself gets.
export const DOSSIER_EINTRAG_ORDER_FIELD = '(dossier-eintrag-order)'

// The field name when a Mosaik-Baustein order file's
// (wissensstadt/bibliothek/mosaik-bausteine/meta.json, issue #185) problem isn't tied to
// one listed ID: invalid JSON, or a schema issue with no path of its own. A
// listed ID with no matching Mosaik-Baustein, or one missing from the list,
// instead names that ID directly, the same way the Viertel order file does.
// Optional (loader.ts's loadOptionalOrder), the same fallback the Dossier
// order file gets.
export const MOSAIK_BAUSTEIN_ORDER_FIELD = '(mosaik-baustein-order)'

// The field name when the Werk order file (atelier-fuer-innovationen/meta.json)
// or a Werk's own Teil order file isn't tied to one listed ID (issue #312): the
// file is missing, invalid JSON, or a schema issue with no path of its own. The
// second also names a published Werk without a published Teil.
export const WERK_ORDER_FIELD = '(werk-order)'
export const TEIL_ORDER_FIELD = '(teil-order)'

// The field name when a Werk sits in the folder reserved for the Werkgeschichte
// (ADR-0008).
export const WERK_SLUG_FIELD = '(werk-slug)'

// The field name when a Teil has the slug reserved for the overview of the Schaubilder
// of its Werk (issue #373).
export const TEIL_SLUG_FIELD = '(teil-slug)'

// The field name when a Schaubild's scene.json, group.json or lesegang.json isn't tied to one of its
// keys (issue #359): invalid JSON, or a schema issue with no path of its own.
export const SCENE_FIELD = '(scene)'
export const GROUP_FIELD = '(group)'
export const LESEGANG_FIELD = '(lesegang)'

// The field name when a scene has neither an Abbildung in its Teil nor an entry in a
// group, so nothing gives it a title or a place in the Werk.
export const SCHAUBILD_ABBILDUNG_FIELD = '(abbildung)'

// The field name when two scenes of a Werk are drawn from the same slide (issue #366).
export const SCHAUBILD_HASH_FIELD = '(schaubild-hash)'

// The field name when two Schaubilder of a Werk have the same address.
export const SCHAUBILD_SLUG_FIELD = '(schaubild-slug)'

// The field name when a link in a body leads to an address of the Atelier that
// no document has, or to an anchor its page doesn't have (issue #312).
export const BODY_LINK_FIELD = '(body-link)'

// The field name when a body isn't valid MDX, or holds a literal `<h2>` or `<h3>`
// in a Teil (issue #312).
export const BODY_FIELD = '(body)'

// The field name when a translation file's problem isn't tied to one
// frontmatter key: it sits next to no document of the configured locale's
// own type (issue #36).
export const TRANSLATION_FIELD = '(translation)'

// The field name when a published document sits inside a Draft that its URL
// depends on (a published Abschnitt in a Draft Kapitel, a published Station
// in a Draft Rundgang): no frontmatter key carries that relationship, since a
// document belongs to its parent by folder location (issue #33).
export const PARENT_FIELD = '(parent)'

// The field name when a Bibliothek document's problem isn't one frontmatter
// key but its resolved URL: an Aufsatz, Dossier or Mosaik-Baustein sharing
// its `/wissensstadt/bibliothek/{slug}` with another of the three (issue #190, ADR-0007).
export const BIBLIOTHEK_SLUG_FIELD = '(bibliothek-slug)'

// The field name when the Bibliothek order file (wissensstadt/bibliothek/meta.json, issue
// #182) isn't tied to one listed ID: invalid JSON, or a schema issue with no
// path of its own (the file itself is optional — a missing file is not an
// error, see loader.ts's loadOptionalOrder). A listed ID with no matching
// Aufsatz, Dossier or Mosaik-Baustein, or one of them missing from the list,
// instead names that ID directly, the same way the Viertel order file does.
export const BIBLIOTHEK_ORDER_FIELD = '(bibliothek-order)'

export class ContentValidationError extends Error {
	readonly file: string
	readonly field: string
	readonly reason: string

	constructor(file: string, field: string, reason: string) {
		super(`${file}: ${field} — ${reason}`)
		this.name = 'ContentValidationError'
		this.file = file
		this.field = field
		this.reason = reason
	}
}
