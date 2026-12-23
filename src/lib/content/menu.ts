import type { RawMenu } from './loader'
import type { Strang, StrangOrShared } from './locations'
import { strangOfId } from './locations'
import { shortTitleOrTitle } from './presentation'
import type { AnyTargets } from './references'
import { resolveAnyReference } from './references'
import type { MenuEntry } from './schemas'

// A resolved Menu entry (glossary: Menu): a label is always resolved here,
// never restated by the Menu file for a content entry.
export interface MenuLink {
	readonly url: string
	readonly label: string
}

// Every document a Menu entry may name, by ID (issue #23): any content
// type's published document resolves, with its URL and label — the same
// any-type reference a Viertel's Hinweis names (issue #93), so both reuse
// references.ts's resolveAnyReference and its target shape.
export interface MenuTargets extends AnyTargets {
	// The Stränge without published content (strang.ts). An entry naming a
	// document of one is left out, so a Menu can be written before its Strang is
	// published. Empty in development, where the document shows like any Draft.
	readonly unpublishedStraenge: ReadonlySet<StrangOrShared>
}

// A content entry's label is the target's Short title, else its title — the
// same rule Navigation uses. An external entry's label is written in the
// Menu file itself. A Menu entry is always strict (issue #33: a Menu can't
// publish a link to an unpublished Draft) — there's no referring document of
// its own to let a Draft target through.
function resolveEntry(file: string, entry: MenuEntry, targets: MenuTargets): MenuLink[] {
	if ('url' in entry) return [{ url: entry.url, label: entry.label }]
	if (targets.known.has(entry.id) && targets.unpublishedStraenge.has(strangOfId(entry.id))) {
		return []
	}

	const target = resolveAnyReference(file, entry.id, entry.id, targets, true)
	return [{ url: target.document.url, label: shortTitleOrTitle(target.document) }]
}

// The Menu file of a Strang's header (issue #301).
export function headerMenuName(strang: Strang): `header-${Strang}` {
	return `header-${strang}`
}

// The Menus the site shows: each Strang's header Menu, which is also its column
// in the footer, and the legal pages.
export type MenuName = ReturnType<typeof headerMenuName> | 'footer-legal'

export function resolveMenus(
	rawMenus: ReadonlyMap<string, RawMenu>,
	targets: MenuTargets,
): ReadonlyMap<string, readonly MenuLink[]> {
	return new Map(
		[...rawMenus].map(([name, { file, entries }]) => [
			name,
			entries.flatMap((entry) => resolveEntry(file, entry, targets)),
		]),
	)
}
