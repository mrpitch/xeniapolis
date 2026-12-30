import type { Abbildung } from './abbildung'
import { extractAbbildungen } from './abbildung'
import { contentAssetUrl, isRelativeImagePath, resolveBodyAssetPath } from './body'
import {
	ContentValidationError,
	PARENT_FIELD,
	SCHAUBILD_ABBILDUNG_FIELD,
	SCHAUBILD_SLUG_FIELD,
} from './errors'
import type { Loaded, LoadedGroup, LoadedScene } from './loader'
import { parentId, teilIdOfSchaubild } from './locations'
import { assertNotDraft } from './references'
import type { Schaubild, SchaubildStelle, Teil, Visibility } from './types'
import { ownSlug, pathUrl, schaubildUrl } from './urls'

// The Abbildung a scene gets its place in the Werk from: its own, or that of the
// Schaubild it lies in, whose `group` then holds its texts.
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

// The texts and the place of every scene of one Teil, by the scene's ID.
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
			const entryId = `${parentId(id)}/${slug}`
			const known = origins.get(entryId)
			if (known) {
				throw new ContentValidationError(
					file,
					slug,
					known.group
						? 'is already listed in a group'
						: 'has an Abbildung in the Teil, so it belongs to no group',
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

function assertUniqueUrls(schaubilder: readonly { file: string; url: string }[]): void {
	const fileByUrl = new Map<string, string>()
	for (const { file, url } of schaubilder) {
		const other = fileByUrl.get(url)
		if (other !== undefined) {
			throw new ContentValidationError(
				file,
				SCHAUBILD_SLUG_FIELD,
				`has the same address as ${other}: ${url}`,
			)
		}
		fileByUrl.set(url, file)
	}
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
	scenes: readonly LoadedScene[],
	groups: readonly LoadedGroup[],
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
	assertUniqueUrls(addresses)
	const urlById = new Map(addresses.map(({ id, url }) => [id, url]))
	const sceneById = new Map(scenes.map((scene) => [scene.id, scene]))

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
				assertNotDraft(loaded, PARENT_FIELD, parent ?? teil, isVisible)
				const { ueberschrift } = abbildung
				return {
					id,
					url: urlById.get(id) ?? '',
					title: group?.title ?? abbildung.unterschrift,
					description: group?.description ?? abbildung.beschreibung,
					draft,
					werkId: parentId(teil.id) ?? '',
					teilId: teil.id,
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
					stelle: stelleOf(teilUrl, ueberschrift),
					scene,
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
