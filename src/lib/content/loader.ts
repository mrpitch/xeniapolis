import fs from 'node:fs'
import path from 'node:path'

import type { z } from 'zod'

import { extractRelativeImages, resolveBodyAssetPath } from './body'
import { MDX_KINDS } from './documents'
import {
	AREA_FOLDER_FIELD,
	BODY_IMAGE_FIELD,
	ContentValidationError,
	FRONTMATTER_FIELD,
	GROUP_FIELD,
	LESEGANG_FIELD,
	MENU_FIELD,
	META_FIELD,
	PARENT_FIELD,
	SCENE_FIELD,
	SITE_FIELD,
	SITE_FILE_NAME,
	TRANSLATION_FIELD,
	WERK_SLUG_FIELD,
} from './errors'
import { splitDocument } from './frontmatter'
import type { Lesegang } from './lesegang'
import { lesegangSchema } from './lesegang'
import {
	areaFolderOutsideStrang,
	deriveId,
	documentFile,
	isBelowTeil,
	isNonSeiteMetaDir,
	isTranslationPath,
	kindOfPath,
	STRAENGE,
	translationLocale,
	WERKGESCHICHTE_ID,
} from './locations'
import type { Meta } from './order'
import type { Group, Scene } from './scene'
import { groupSchema, sceneSchema } from './scene'
import type { MenuEntry, Site, TranslationFrontmatter } from './schemas'
import {
	abschnittFrontmatterSchema,
	abschnittTranslationFrontmatterSchema,
	aufsatzFrontmatterSchema,
	dossierEintragFrontmatterSchema,
	dossierFrontmatterSchema,
	ereignisFrontmatterSchema,
	kapitelFrontmatterSchema,
	kapitelTranslationFrontmatterSchema,
	menuSchema,
	metaSchema,
	mosaikBausteinFrontmatterSchema,
	personFrontmatterSchema,
	rundgangFrontmatterSchema,
	seiteFrontmatterSchema,
	siteSchema,
	stationFrontmatterSchema,
	teilFrontmatterSchema,
	teilTranslationFrontmatterSchema,
	themaFrontmatterSchema,
	themaTranslationFrontmatterSchema,
	translationFrontmatterSchema,
	viertelFrontmatterSchema,
	viertelTranslationFrontmatterSchema,
	werkFrontmatterSchema,
	werkTranslationFrontmatterSchema,
	zentrumFrontmatterSchema,
} from './schemas'
import type { MdxKind } from './types'

// This module is the only one in the content layer that reads the file
// system (plus validateBodyImages' existence check): everything it returns is
// plain data that the pure modules (viertel.ts, navigation.ts, …) resolve.

// Exported for the Xeniapolis completion gate (scripts/xeniapolis-gate-rules.ts), which asks
// each type's own schema which required fields a page leaves empty or absent.
export const FRONTMATTER_SCHEMAS = {
	seite: seiteFrontmatterSchema,
	viertel: viertelFrontmatterSchema,
	zentrum: zentrumFrontmatterSchema,
	aufsatz: aufsatzFrontmatterSchema,
	kapitel: kapitelFrontmatterSchema,
	abschnitt: abschnittFrontmatterSchema,
	thema: themaFrontmatterSchema,
	rundgang: rundgangFrontmatterSchema,
	station: stationFrontmatterSchema,
	dossier: dossierFrontmatterSchema,
	dossierEintrag: dossierEintragFrontmatterSchema,
	mosaikBaustein: mosaikBausteinFrontmatterSchema,
	ereignis: ereignisFrontmatterSchema,
	person: personFrontmatterSchema,
	werk: werkFrontmatterSchema,
	teil: teilFrontmatterSchema,
} as const satisfies Record<MdxKind, z.ZodType>

// A translation file may set exactly the keys of its type's translation
// schema (issue #36): every type's title, Short title, description and slug,
// plus a Viertel's Leitsatz and Steckbrief, a Kapitel's or Thema's Untertitel
// or Teaser.
const TRANSLATION_SCHEMAS = {
	seite: translationFrontmatterSchema,
	viertel: viertelTranslationFrontmatterSchema,
	zentrum: translationFrontmatterSchema,
	aufsatz: translationFrontmatterSchema,
	kapitel: kapitelTranslationFrontmatterSchema,
	abschnitt: abschnittTranslationFrontmatterSchema,
	thema: themaTranslationFrontmatterSchema,
	rundgang: translationFrontmatterSchema,
	station: translationFrontmatterSchema,
	dossier: translationFrontmatterSchema,
	dossierEintrag: translationFrontmatterSchema,
	mosaikBaustein: translationFrontmatterSchema,
	ereignis: translationFrontmatterSchema,
	person: translationFrontmatterSchema,
	werk: werkTranslationFrontmatterSchema,
	teil: teilTranslationFrontmatterSchema,
} as const satisfies Record<MdxKind, z.ZodObject>

// A document as read from disk, before its references, order and URL are
// resolved: its ID, the source file for error messages, the validated
// frontmatter (Draft flag included) and the body. Resolution (viertel.ts,
// kapitel.ts, …) turns it into the public type and drops `file`.
export type Loaded<K extends MdxKind> = {
	readonly id: string
	// The source file's path relative to the content directory.
	readonly file: string
	readonly body: string
} & z.infer<(typeof FRONTMATTER_SCHEMAS)[K]>

export type LoadedContent = { readonly [K in MdxKind]: readonly Loaded<K>[] }

// A loaded document of any type, reduced to what every type shares — for the
// graph's checks that span every type (IDs, bodies).
export interface LoadedDocument {
	readonly kind: MdxKind
	readonly id: string
	readonly file: string
	readonly body: string
	readonly draft: boolean
}

export function listLoaded(content: LoadedContent): LoadedDocument[] {
	return MDX_KINDS.flatMap((kind) =>
		(content[kind] as readonly Omit<LoadedDocument, 'kind'>[]).map(({ id, file, body, draft }) => ({
			kind,
			id,
			file,
			body,
			draft,
		})),
	)
}

// One validator for the data of every content file: only the schema differs, and the field
// an error names when its issue has no path. It
// infers the schema, not its output: from a union of schemas, TypeScript picks one
// output, and which one depends on the order it checks files in.
function validateData<Schema extends z.ZodType>(
	schema: Schema,
	file: string,
	data: unknown,
	fallbackField = FRONTMATTER_FIELD,
): z.infer<Schema> {
	const result = schema.safeParse(data)
	if (!result.success) {
		const issue = result.error.issues[0]
		const field = issue.path.length > 0 ? issue.path.join('.') : fallbackField
		throw new ContentValidationError(file, field, issue.message)
	}
	return result.data
}

function listMdxFiles(contentDir: string): string[] {
	const entries = fs.readdirSync(contentDir, { recursive: true, withFileTypes: true })
	return entries
		.filter((entry) => entry.isFile() && entry.name.endsWith('.mdx'))
		.map((entry) => path.relative(contentDir, path.join(entry.parentPath, entry.name)))
		.sort()
}

// The Werkgeschichte's folder can't hold a Werk (ADR-0008). A numbering style is
// what only a Werk has; without this check the Seite schema would drop it. A
// Teil in the folder fails in werk.ts.
function assertNoWerk(file: string, frontmatter: unknown): void {
	if (typeof frontmatter === 'object' && frontmatter !== null && 'zaehlung' in frontmatter) {
		throw new ContentValidationError(
			file,
			WERK_SLUG_FIELD,
			'this folder is the Werkgeschichte: a Werk needs another slug',
		)
	}
}

// The one document loader (issue #23): reads, splits and validates every
// standalone .mdx file under the content directory against its type's schema
// and derives its ID. Which type a file is comes from its location alone
// (locations.ts). Drafts are loaded and validated like any document — hiding
// them is the graph's `isVisible`, not the loader's.
export function loadDocuments(contentDir: string): LoadedContent {
	const result: { [K in MdxKind]: Loaded<K>[] } = {
		seite: [],
		viertel: [],
		zentrum: [],
		aufsatz: [],
		kapitel: [],
		abschnitt: [],
		thema: [],
		rundgang: [],
		station: [],
		dossier: [],
		dossierEintrag: [],
		mosaikBaustein: [],
		ereignis: [],
		person: [],
		werk: [],
		teil: [],
	}

	for (const relativePath of listMdxFiles(contentDir)) {
		if (isTranslationPath(relativePath)) continue

		const kind = kindOfPath(relativePath)
		const raw = fs.readFileSync(path.join(contentDir, relativePath), 'utf8')
		const { frontmatter, body } = splitDocument(relativePath, raw)
		const data = validateData(FRONTMATTER_SCHEMAS[kind], relativePath, frontmatter)
		const id = deriveId(relativePath)
		if (id === WERKGESCHICHTE_ID) assertNoWerk(relativePath, frontmatter)
		if (isBelowTeil(id)) {
			throw new ContentValidationError(
				relativePath,
				PARENT_FIELD,
				'sits below a Teil, which is one page: make it a heading in the Teil',
			)
		}
		const document = { id, file: relativePath, body, ...data }
		;(result[kind] as unknown[]).push(document)
	}

	return result
}

// A data file is JSON (meta.json, site.json, a Menu file); this is the one
// place that reads it and turns a parse failure into a ContentValidationError.
function readJsonFile(relativePath: string, absolutePath: string, field: string): unknown {
	const raw = fs.readFileSync(absolutePath, 'utf8')
	try {
		return JSON.parse(raw)
	} catch (error) {
		const reason = error instanceof Error ? error.message : String(error)
		throw new ContentValidationError(relativePath, field, `invalid JSON: ${reason}`)
	}
}

const META_FILE_NAME = 'meta.json'

function parseMeta(
	file: string,
	absolutePath: string,
	field: string,
	schema: typeof metaSchema,
): Meta {
	const data = readJsonFile(file, absolutePath, field)
	const parsed = schema.safeParse(data)
	if (!parsed.success) {
		throw new ContentValidationError(file, field, parsed.error.issues[0].message)
	}
	return { file, order: parsed.data }
}

function listMetaFiles(contentDir: string): string[] {
	const entries = fs.readdirSync(contentDir, { recursive: true, withFileTypes: true })
	return entries
		.filter((entry) => entry.isFile() && entry.name === META_FILE_NAME)
		.map((entry) => path.relative(contentDir, path.join(entry.parentPath, entry.name)))
		.filter((relativePath) => !isNonSeiteMetaDir(relativePath))
		.sort()
}

// meta.json sits beside the index.mdx of the folder it orders, so the folder's
// ID is the same ID the loader would derive for that index.mdx.
function folderIdOf(relativePath: string): string {
	const dir = path.dirname(relativePath)
	if (dir === '.') return ''
	return dir.split(path.sep).join('/')
}

// A Seite folder's children's order (issue #26). Keyed by the folder's ID; a
// folder with no meta.json has no entry here, and the content graph sorts its
// children by their natural key instead. The meta.json files that order
// non-Seite children (loadOrder, below) are not part of this scan.
export function loadMeta(contentDir: string): Map<string, Meta> {
	const result = new Map<string, Meta>()

	for (const relativePath of listMetaFiles(contentDir)) {
		const meta = parseMeta(
			relativePath,
			path.join(contentDir, relativePath),
			META_FIELD,
			metaSchema,
		)
		result.set(folderIdOf(relativePath), meta)
	}

	return result
}

// An optional order file of non-Seite children (issue #182's Bibliothek
// order, issue #184's Dossier number): the meta.json of one folder, read
// directly by that folder's ID, or `undefined` when it doesn't exist — the
// Bibliothek's own (`wissensstadt/bibliothek/meta.json`) and the Dossiers' own
// (`wissensstadt/bibliothek/dossiers/meta.json`) are both optional, falling back to
// natural order (bibliothek.ts's orderBibliothekEintraege, dossier.ts's
// resolveDossiers) instead of failing the build, since a content tree with
// no curated order yet is still a valid one (every fixture that predates
// these issues has no such file). `field` names the file's own error kind
// (errors.ts) for a JSON or schema problem once the file does exist.
export function loadOptionalOrder(
	contentDir: string,
	folderId: string,
	field: string,
	schema: typeof metaSchema = metaSchema,
): Meta | undefined {
	const file = path.join(folderId, META_FILE_NAME)
	const absolutePath = path.join(contentDir, file)
	if (!fs.existsSync(absolutePath)) return undefined
	return parseMeta(file, absolutePath, field, schema)
}

// A required order file of non-Seite children (issues #28, #30, #32): the
// meta.json of one folder, read directly by that folder's ID — `wissensstadt/stadt` for
// the Viertel, a Kapitel's ID for its Abschnitte, a Rundgang's ID for its
// Stationen. Required, since an explicit order is the source of a number,
// not a natural-key fallback. `field` names the file's own error kind
// (errors.ts); `schema` is the list's own shape, non-empty for Stationen.
export function loadOrder(
	contentDir: string,
	folderId: string,
	field: string,
	schema: typeof metaSchema = metaSchema,
): Meta {
	const meta = loadOptionalOrder(contentDir, folderId, field, schema)
	if (!meta) {
		throw new ContentValidationError(path.join(folderId, META_FILE_NAME), field, 'file not found')
	}
	return meta
}

// Site-wide facts (issue #27): one data file at the content directory's root.
export function loadSite(contentDir: string): Site {
	const absolutePath = path.join(contentDir, SITE_FILE_NAME)
	if (!fs.existsSync(absolutePath)) {
		throw new ContentValidationError(SITE_FILE_NAME, SITE_FIELD, 'file not found')
	}

	const data = readJsonFile(SITE_FILE_NAME, absolutePath, SITE_FIELD)
	return validateData(siteSchema, SITE_FILE_NAME, data, SITE_FIELD)
}

const MENUS_DIR_NAME = 'menus'

export interface RawMenu {
	// The Menu file's path relative to the content directory, for error messages.
	readonly file: string
	readonly entries: readonly MenuEntry[]
}

function listMenuFiles(contentDir: string): string[] {
	const menusDir = path.join(contentDir, MENUS_DIR_NAME)
	if (!fs.existsSync(menusDir)) return []

	return fs
		.readdirSync(menusDir, { withFileTypes: true })
		.filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
		.map((entry) => path.join(MENUS_DIR_NAME, entry.name))
		.sort()
}

// One JSON file per Menu (issue #27), named after the Menu (footer-legal.json,
// header-wissensstadt.json). Keyed by that name; ID resolution against the
// documents happens in menu.ts, which stays pure like navigation.ts.
export function loadMenus(contentDir: string): ReadonlyMap<string, RawMenu> {
	const result = new Map<string, RawMenu>()

	for (const relativePath of listMenuFiles(contentDir)) {
		const data = readJsonFile(relativePath, path.join(contentDir, relativePath), MENU_FIELD)

		const parsed = menuSchema.safeParse(data)
		if (!parsed.success) {
			const issue = parsed.error.issues[0]
			throw new ContentValidationError(relativePath, MENU_FIELD, issue.message)
		}

		const name = path.basename(relativePath, '.json')
		result.set(name, { file: relativePath, entries: parsed.data })
	}

	return result
}

const SCENE_FILE_NAME = 'scene.json'
const GROUP_FILE_NAME = 'group.json'
const LESEGANG_FILE_NAME = 'lesegang.json'

// A Schaubild as read from disk (issue #359): its folder is its ID, `images` are the
// pictures of its scene as paths under the content directory.
export interface LoadedScene {
	readonly id: string
	readonly file: string
	readonly draft: boolean
	readonly scene: Scene
	readonly images: readonly string[]
}

export interface LoadedGroup {
	readonly id: string
	readonly file: string
	readonly entries: Group
}

export interface LoadedLesegang {
	readonly id: string
	readonly file: string
	readonly blickpunkte: Lesegang
}

// Every file of the Schaubilder, as resolveSchaubilder takes them.
export interface LoadedSchaubilder {
	readonly scenes: readonly LoadedScene[]
	readonly groups: readonly LoadedGroup[]
	readonly lesegaenge: readonly LoadedLesegang[]
}

// Every file of this name in the content directory, wherever it lies, so one in a
// folder where no Schaubild can be fails (schaubild.ts) instead of being skipped.
function listFilesNamed(contentDir: string, name: string): string[] {
	return fs
		.readdirSync(contentDir, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile() && entry.name === name)
		.map((entry) => path.relative(contentDir, path.join(entry.parentPath, entry.name)))
		.sort()
}

function readSchaubildFile<Schema extends z.ZodType>(
	contentDir: string,
	file: string,
	field: string,
	schema: Schema,
): z.infer<Schema> {
	const data = readJsonFile(file, path.join(contentDir, file), field)
	return validateData(schema, file, data, field)
}

// The scenes of all Schaubilder, each checked against the contract (scene.ts) and
// for its pictures, which lie next to it.
function loadScenes(contentDir: string): LoadedScene[] {
	return listFilesNamed(contentDir, SCENE_FILE_NAME).map((file) => {
		const id = folderIdOf(file)
		const { draft, ...scene } = readSchaubildFile(contentDir, file, SCENE_FIELD, sceneSchema)
		const images = scene.nodes.flatMap((node, index) => {
			if (node.kind !== 'image') return []
			const image = path.posix.join(id, node.src)
			if (!fs.existsSync(path.join(contentDir, image))) {
				throw new ContentValidationError(file, `nodes.${index}.src`, `image not found: ${node.src}`)
			}
			return [image]
		})
		return { id, file, draft, scene, images }
	})
}

// The files of this name that say more about a Schaubild, each next to its scene.
function loadBesideScenes<Schema extends z.ZodType>(
	contentDir: string,
	name: string,
	field: string,
	schema: Schema,
): { id: string; file: string; data: z.infer<Schema> }[] {
	return listFilesNamed(contentDir, name).map((file) => {
		if (!fs.existsSync(path.join(contentDir, path.dirname(file), SCENE_FILE_NAME))) {
			throw new ContentValidationError(
				file,
				field,
				`belongs to no Schaubild: expected a ${SCENE_FILE_NAME} next to it`,
			)
		}
		return { id: folderIdOf(file), file, data: readSchaubildFile(contentDir, file, field, schema) }
	})
}

// The scenes of all Schaubilder with their groups (what lies in them) and their Lesegänge.
export function loadSchaubilder(contentDir: string): LoadedSchaubilder {
	return {
		scenes: loadScenes(contentDir),
		groups: loadBesideScenes(contentDir, GROUP_FILE_NAME, GROUP_FIELD, groupSchema).map(
			({ data, ...group }) => ({ ...group, entries: data }),
		),
		lesegaenge: loadBesideScenes(
			contentDir,
			LESEGANG_FILE_NAME,
			LESEGANG_FIELD,
			lesegangSchema,
		).map(({ data, ...lesegang }) => ({ ...lesegang, blickpunkte: data })),
	}
}

// Every relative image a body references (issue #35) must actually sit next
// to the document — the one fs check this module adds for the content
// graph's body validation pass (graph.ts), which calls this once per body
// once every type is loaded. `file` is the file holding the body (the
// document or one of its translations), for the error. Returns the resolved
// paths so buildContentGraph can expose them as graph.bodyImages.
export function validateBodyImages(
	contentDir: string,
	id: string,
	file: string,
	body: string,
): string[] {
	return extractRelativeImages(body).map((relativeImagePath) => {
		const resolved = resolveBodyAssetPath(id, relativeImagePath)
		if (!fs.existsSync(path.join(contentDir, resolved))) {
			throw new ContentValidationError(
				file,
				BODY_IMAGE_FIELD,
				`image not found: ${relativeImagePath}`,
			)
		}
		return resolved
	})
}

function listFolders(contentDir: string, parent: string): string[] {
	const absolutePath = path.join(contentDir, parent)
	if (!fs.existsSync(absolutePath)) return []
	return fs
		.readdirSync(absolutePath, { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.map((entry) => path.posix.join(parent, entry.name))
		.sort()
}

// Fails for an area folder of the Wissensstadt outside its Strang (issue
// #302), naming the folder and where it belongs.
export function validateAreaFolders(contentDir: string): void {
	for (const folder of ['', ...STRAENGE].flatMap((parent) => listFolders(contentDir, parent))) {
		const belongsAt = areaFolderOutsideStrang(folder)
		if (belongsAt !== undefined) {
			throw new ContentValidationError(
				folder,
				AREA_FOLDER_FIELD,
				`an area of the Wissensstadt outside its Strang: move it to ${belongsAt}`,
			)
		}
	}
}

export interface Translation {
	// The translation file's path relative to the content directory, for
	// error messages.
	readonly file: string
	readonly frontmatter: TranslationFrontmatter
	readonly body: string
}

// Every document's sibling translation file for each configured locale
// (issue #36, ADR-0001): wissensstadt/idee/index.mdx's translation for locale "xx" is
// wissensstadt/idee/index.xx.mdx, the root Seite's is wissensstadt/index.xx.mdx — for a document of
// any type. Keyed by locale, then by the document's ID; a locale without a
// translation for a document has no entry, and the fallback to the German
// document is translation.ts's job. A translation file is validated with its
// document type's translation schema: a frontmatter key outside it throws
// naming the file and that key, and a translation file next to no document
// of that locale's own type throws instead of being skipped. A file for an
// unconfigured locale is never read, so it can't become a stray document
// either (locations.ts's isTranslationPath).
export function loadTranslations(
	contentDir: string,
	locales: readonly string[],
	kindById: ReadonlyMap<string, MdxKind>,
): ReadonlyMap<string, ReadonlyMap<string, Translation>> {
	const result = new Map<string, Map<string, Translation>>(
		locales.map((locale) => [locale, new Map()]),
	)
	if (locales.length === 0) return result

	for (const file of listMdxFiles(contentDir)) {
		const locale = translationLocale(file)
		if (locale === undefined || !locales.includes(locale)) continue

		const id = deriveId(file.replace(`.${locale}.mdx`, '.mdx'))
		const kind = kindById.get(id)
		if (kind === undefined || file !== documentFile(id, locale)) {
			throw new ContentValidationError(
				file,
				TRANSLATION_FIELD,
				`translates no document: expected ${documentFile(id)} next to it`,
			)
		}

		const raw = fs.readFileSync(path.join(contentDir, file), 'utf8')
		const { frontmatter, body } = splitDocument(file, raw)
		const schema = TRANSLATION_SCHEMAS[kind]

		const rawFrontmatter = (frontmatter ?? {}) as Record<string, unknown>
		for (const key of Object.keys(rawFrontmatter)) {
			if (!(key in schema.shape)) {
				throw new ContentValidationError(file, key, 'is not a translatable field')
			}
		}

		const data = validateData(schema as z.ZodType<TranslationFrontmatter>, file, frontmatter)
		result.get(locale)?.set(id, { file, frontmatter: data, body })
	}

	return result
}
