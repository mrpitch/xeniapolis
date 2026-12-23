import { ContentValidationError, ROOT_SEITE_FIELD } from './errors'
import type { StrangOrShared } from './locations'
import { documentFile, parentId, ROOT_STRANG, strangOfId } from './locations'
import type { Meta } from './order'
import { reconcileOrder } from './order'
import { toLink } from './presentation'
import type { NavigationLink, NavigationNode, Seite, Site } from './types'

export interface Navigation {
	readonly tree: NavigationNode
	// The front page of a Strang: the visible Seite site.json configures. The
	// root Seite for a Strang without one and for shared documents.
	getFrontPage(strang: StrangOrShared): NavigationLink
	// The visible siblings of a Seite in Navigation order, itself included —
	// the sequence its previous/next walk (trail.ts). They all belong to the
	// same Strang, or are all shared. Undefined for a front page, which starts
	// its own sequence, and for an ID that isn't a visible Seite.
	getSiblings(id: string): readonly NavigationLink[] | undefined
}

// A folder's natural key, used when it has no meta.json: date first (once a
// later content type carries one), then title.
function compareByNaturalKey(a: Seite, b: Seite): number {
	return a.title.localeCompare(b.title, 'de')
}

// Every folder's Seiten, Drafts included, in meta.json order (issue #26), or by
// natural key without one. Fails for a meta.json that doesn't list exactly its
// folder's Seiten.
export function orderSeiten(
	seiten: readonly Seite[],
	metaByFolder: ReadonlyMap<string, Meta>,
): ReadonlyMap<string, readonly Seite[]> {
	const childrenByParent = new Map<string, Seite[]>()
	for (const seite of seiten) {
		const parent = parentId(seite.id)
		if (parent === undefined) continue
		const siblings = childrenByParent.get(parent) ?? []
		siblings.push(seite)
		childrenByParent.set(parent, siblings)
	}

	// A meta.json with zero actual children still needs validating: every one
	// of its listed IDs is unknown.
	const folderIds = new Set<string>([...childrenByParent.keys(), ...metaByFolder.keys()])
	const orderedChildrenByParent = new Map<string, Seite[]>()
	for (const folderId of folderIds) {
		const meta = metaByFolder.get(folderId)
		const children = childrenByParent.get(folderId) ?? []
		orderedChildrenByParent.set(
			folderId,
			meta ? reconcileOrder(meta, children, 'Seite') : [...children].sort(compareByNaturalKey),
		)
	}
	return orderedChildrenByParent
}

// The Navigation tree (glossary: Navigation) from the Seite folder hierarchy
// plus each folder's own order (orderSeiten, above): a Seite's parent is the
// folder it sits in. Only Seite is part of this tree; the other types'
// hierarchy lives in trail.ts and sitemap.ts.
//
// The root Seite is the one at `/` (ID `''`), or, in a tree without a visible
// one, the one at the top folder of the Wissensstadt (issue #331). That one then has the
// other top-level Seiten as children after its own, so the tree holds the same
// Seiten either way.
//
// A Draft (glossary, issue #33) stays a structurally real child for
// meta.json's own reconciliation — it is still an actual file on disk — but
// every exposed view hides it when `isVisible` says so. Its own children, if
// any, reparent to its nearest visible ancestor, the same rule the Sitemap
// uses.
export function buildNavigation(
	seiten: readonly Seite[],
	orderedChildrenByParent: ReadonlyMap<string, readonly Seite[]>,
	straenge: Site['straenge'],
	isVisible: (seite: Seite) => boolean,
): Navigation {
	const byId = new Map(seiten.map((seite) => [seite.id, seite]))
	const frontPageIds = new Set(Object.values(straenge).map(({ frontPageId }) => frontPageId))

	function visibleSeite(id: string): Seite | undefined {
		const seite = byId.get(id)
		return seite && isVisible(seite) ? seite : undefined
	}

	const root = visibleSeite('') ?? visibleSeite(ROOT_STRANG)
	if (!root) {
		throw new ContentValidationError(
			documentFile(ROOT_STRANG),
			ROOT_SEITE_FIELD,
			'neither this file nor index.mdx is a published Seite, so Navigation has no root',
		)
	}
	const rootId = root.id

	// A hidden child's own children reparent to its nearest visible ancestor
	// instead of disappearing with it.
	function visibleDescendants(id: string): NavigationNode[] {
		const children = orderedChildrenByParent.get(id) ?? []
		return children
			.filter((child) => child.id !== rootId)
			.flatMap((child) => (isVisible(child) ? [buildNode(child)] : visibleDescendants(child.id)))
	}

	function buildNode(seite: Seite): NavigationNode {
		return { ...toLink(seite), children: visibleDescendants(seite.id) }
	}

	// Previous/next walk the same reparented tree `buildNode` returns, so a
	// Draft's published children are siblings of its own visible siblings.
	const rootNode = buildNode(root)
	const tree: NavigationNode =
		rootId === ''
			? rootNode
			: { ...rootNode, children: [...rootNode.children, ...visibleDescendants('')] }
	const siblingsById = new Map<string, readonly NavigationLink[]>()
	function indexSiblings(node: NavigationNode) {
		const siblings = node.children.map(({ children: _children, ...link }) => link)
		for (const { id } of siblings) {
			if (frontPageIds.has(id)) continue
			siblingsById.set(
				id,
				siblings.filter(
					(sibling) => !frontPageIds.has(sibling.id) && strangOfId(sibling.id) === strangOfId(id),
				),
			)
		}
		node.children.forEach(indexSiblings)
	}
	indexSiblings(tree)

	return {
		tree,
		getFrontPage(strang) {
			const id = strang === 'shared' ? undefined : straenge[strang].frontPageId
			return toLink((id === undefined ? undefined : visibleSeite(id)) ?? root)
		},
		getSiblings(id) {
			return siblingsById.get(id)
		},
	}
}
