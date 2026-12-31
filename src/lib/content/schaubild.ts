import type { Abbildung } from './abbildung'
import { extractAbbildungen } from './abbildung'
import { contentAssetUrl, isRelativeImagePath, resolveBodyAssetPath } from './body'
import {
	ContentValidationError,
	PARENT_FIELD,
	SCHAUBILD_ABBILDUNG_FIELD,
	SCHAUBILD_HASH_FIELD,
	SCHAUBILD_SLUG_FIELD,
} from './errors'
import { resolveLesegang } from './lesegang'
import type { Loaded, LoadedGroup, LoadedScene, LoadedSchaubilder } from './loader'
import { parentId, teilIdOfSchaubild } from './locations'
import { assertNotDraft } from './references'
import type { Schaubild, SchaubildStelle, Teil, Visibility } from './types'
import { ownSlug, pathUrl, schaubildUrl } from './urls'

// What a scene gets its texts from: its own Abbildung, or the `group` of the Schaubild it lies in.
// The Abbildung is then that Schaubild's, which gives it its position in the order.
interface Origin {
	readonly abbildung: Abbildung
	readonly group?: { readonly id: string; readonly title: string; readonly description: string }
}

// The place of an Abbildung below this heading, or in the Teil itself without one.
export function stelleOf(
	teilUrl: string,
	heading?: { id: string; title: string },
): SchaubildStelle {
	if (!heading) return { url: teilUrl }
	return { title: heading.title, anchor: heading.id, url: `${teilUrl}#${heading.id}` }
}

// The texts and the Abbildung of every scene of one Teil, by the scene's ID.
function originsOf(
	teil: Loaded<'teil'>,
	scenes: readonly LoadedScene[],
	groups: readonly LoadedGroup[],
): Map<string, Origin> {
	const abbildungen = extractAbbildungen(teil.file, teil.body)
	const origins = new Map<string, Origin>()
	for (const { id } of scenes) {
		const abbildung = abbildungen.find(({ anchor }) => anchor === ownSlug(id))
		if (abbildung) origins.set(id, { abbildung })
	}

	for (const { id, file, entries } of groups) {
		const own = origins.get(id)
		if (!own || own.group) {
			throw new ContentValidationError(
				file,
				SCHAUBILD_ABBILDUNG_FIELD,
				'belongs to no Schaubild with an Abbildung of its own',
			)
		}
		for (const { slug, title, description } of entries) {
			// Only named: it has its texts elsewhere.
			if (title === undefined || description === undefined) continue
			const entryId = `${parentId(id)}/${slug}`
			const known = origins.get(entryId)
			if (known) {
				throw new ContentValidationError(
					file,
					slug,
					known.group
						? 'is already listed in a group'
						: 'has an Abbildung in the Teil, which gives it its texts: name it by its slug alone',
				)
			}
			if (!scenes.some((scene) => scene.id === entryId)) {
				throw new ContentValidationError(file, slug, `has no scene: expected ${entryId}/scene.json`)
			}
			origins.set(entryId, { abbildung: own.abbildung, group: { id, title, description } })
		}
	}
	return origins
}

// Fails for the second file with the same value.
function assertUnique(
	entries: readonly { file: string; value: string | undefined }[],
	field: string,
	reasonFor: (other: string, value: string) => string,
): void {
	const fileByValue = new Map<string, string>()
	for (const { file, value } of entries) {
		if (value === undefined) continue
		const other = fileByValue.get(value)
		if (other !== undefined) throw new ContentValidationError(file, field, reasonFor(other, value))
		fileByValue.set(value, file)
	}
}

// Fails for an entry of a group that names no Schaubild lying in its deck.
function assertLiesIn(
	entry: LoadedScene | undefined,
	hashes: readonly string[],
	{ file, slug }: { file: string; slug: string },
): asserts entry is LoadedScene {
	if (!entry) throw new ContentValidationError(file, slug, 'has no scene in this Werk')
	if (entry.scene.hash === undefined || !hashes.includes(entry.scene.hash)) {
		throw new ContentValidationError(
			file,
			slug,
			`does not lie in this Schaubild: no frame has the hash of ${entry.file}`,
		)
	}
}

// The Schaubilder that lie in this one: first those its group names, in that order, then every
// other embedded slide that is a Schaubild of the Werk, found by the hash of its frame.
function contentsOf(
	{ id, scene }: LoadedScene,
	ofWerk: readonly LoadedScene[],
	group: LoadedGroup | undefined,
): string[] {
	const hashes = scene.nodes.flatMap((node) =>
		node.kind === 'frame' && node.hash !== undefined ? [node.hash] : [],
	)
	const contents = new Set<string>()
	if (group) {
		for (const { slug } of group.entries) {
			const entry = ofWerk.find((item) => ownSlug(item.id) === slug)
			assertLiesIn(entry, hashes, { file: group.file, slug })
			if (contents.has(entry.id)) {
				throw new ContentValidationError(group.file, slug, 'is already listed in this group')
			}
			contents.add(entry.id)
		}
	}
	for (const hash of hashes) {
		const embedded = ofWerk.find((item) => item.id !== id && item.scene.hash === hash)
		if (embedded) contents.add(embedded.id)
	}
	return [...contents]
}

// Every loaded Schaubild, Drafts included, as the target of a link in a text.
export interface SchaubildAddress {
	readonly id: string
	readonly file: string
	readonly draft: boolean
	readonly url: string
	readonly werkId: string
}

export interface ResolvedSchaubilder {
	readonly schaubilder: readonly Schaubild[]
	readonly addresses: readonly SchaubildAddress[]
}

// Gives every scene its texts and its place in the Werk (issue #359). `teile` are the
// loaded Teile, `visibleTeile` the ones the graph shows, whose order the result follows; within
// a Teil it follows the text, a group after the Schaubild it lies in, in the order of its entries.
export function resolveSchaubilder(
	{ scenes, groups, lesegaenge }: LoadedSchaubilder,
	teile: readonly Loaded<'teil'>[],
	visibleTeile: readonly Teil[],
	isVisible: Visibility,
): ResolvedSchaubilder {
	const teilById = new Map(teile.map((teil) => [teil.id, teil]))
	for (const { id, file } of [...scenes, ...groups]) {
		if (teilById.has(teilIdOfSchaubild(id) ?? '')) continue
		throw new ContentValidationError(
			file,
			PARENT_FIELD,
			'belongs to no Teil: expected <werk>/<teil>/schaubilder/<schaubild>/',
		)
	}

	const addresses = scenes.map(({ id, file, draft }) => {
		const werkId = parentId(teilIdOfSchaubild(id) ?? '') ?? ''
		return { id, file, draft, werkId, url: schaubildUrl(pathUrl(werkId), id) }
	})
	assertUnique(
		addresses.map(({ file, url }) => ({ file, value: url })),
		SCHAUBILD_SLUG_FIELD,
		(other, url) => `has the same address as ${other}: ${url}`,
	)
	const urlById = new Map(addresses.map(({ id, url }) => [id, url]))
	const sceneById = new Map(scenes.map((scene) => [scene.id, scene]))
	const groupById = new Map(groups.map((group) => [group.id, group]))
	const lesegangById = new Map(lesegaenge.map((lesegang) => [lesegang.id, lesegang]))
	const scenesByWerk = new Map<string, LoadedScene[]>()
	addresses.forEach(({ werkId }, index) => {
		scenesByWerk.set(werkId, [...(scenesByWerk.get(werkId) ?? []), scenes[index]])
	})
	// One slide is one Schaubild, in however many decks it is embedded.
	for (const ofWerk of scenesByWerk.values()) {
		assertUnique(
			ofWerk.map(({ file, scene }) => ({ file, value: scene.hash })),
			SCHAUBILD_HASH_FIELD,
			(other) => `is the same slide as ${other}, which is one Schaubild`,
		)
	}

	const schaubilderByTeil = new Map(
		teile.map((teil) => {
			const ofTeil = scenes.filter(({ id }) => teilIdOfSchaubild(id) === teil.id)
			if (ofTeil.length === 0) return [teil.id, []]
			const origins = originsOf(
				teil,
				ofTeil,
				groups.filter(({ id }) => teilIdOfSchaubild(id) === teil.id),
			)
			const teilUrl = pathUrl(teil.id)
			const werkId = parentId(teil.id) ?? ''
			const ofWerk = scenesByWerk.get(werkId) ?? []

			const schaubilder = ofTeil.map((loaded): Schaubild => {
				const { id, file, draft, scene } = loaded
				const origin = origins.get(id)
				if (!origin) {
					throw new ContentValidationError(
						file,
						SCHAUBILD_ABBILDUNG_FIELD,
						`has no Abbildung with the anchor "${ownSlug(id)}" in ${teil.file} and no entry in the group.json of another Schaubild`,
					)
				}
				const { abbildung, group } = origin
				const parent = group && sceneById.get(group.id)
				const lesegang = lesegangById.get(id)
				assertNotDraft(loaded, PARENT_FIELD, parent ?? teil, isVisible)
				return {
					id,
					url: urlById.get(id) ?? '',
					title: group?.title ?? abbildung.unterschrift,
					description: group?.description ?? abbildung.beschreibung,
					draft,
					werkId,
					teilId: group ? undefined : teil.id,
					abbildung: group
						? undefined
						: {
								anchor: abbildung.anchor,
								position: abbildung.position,
								bildUrl: isRelativeImagePath(abbildung.bild)
									? contentAssetUrl(resolveBodyAssetPath(teil.id, abbildung.bild))
									: abbildung.bild,
							},
					gruppeId: group?.id,
					enthaelt: contentsOf(loaded, ofWerk, groupById.get(id)).filter((entryId) => {
						const entry = sceneById.get(entryId)
						return entry && isVisible(entry)
					}),
					stelle: group ? undefined : stelleOf(teilUrl, abbildung.ueberschrift),
					scene,
					lesegang: lesegang && resolveLesegang(lesegang, scene, teil),
				}
			})
			function positionOf({ id, gruppeId }: Schaubild): number {
				return (origins.get(id)?.abbildung.position ?? 0) + (gruppeId === undefined ? 0 : 0.5)
			}
			// The entries of a group share a position, and `origins` has them in its order.
			const order = [...origins.keys()]
			schaubilder.sort(
				(a, b) => positionOf(a) - positionOf(b) || order.indexOf(a.id) - order.indexOf(b.id),
			)
			return [teil.id, schaubilder]
		}),
	)

	return {
		addresses,
		schaubilder: visibleTeile.flatMap(({ id }) =>
			(schaubilderByTeil.get(id) ?? []).filter(isVisible),
		),
	}
}
