import type { NavigationLink } from './types'

// A document carrying a title and an optional Short title: every content
// type satisfies this, without the helpers below claiming any one of them
// by name.
export interface ShortTitled {
	readonly title: string
	readonly shortTitle?: string
}

// The glossary's Short title: a document's shorter name for places where
// space is tight (Menus, breadcrumbs, previous/next), its title otherwise.
// Navigation, Menu resolution and the Sitemap all use this one rule.
//
// Duplicated, deliberately, as @/lib/utils/short-title-or-title.ts: this
// file stays import-free beyond its own content types (content:images and
// content:check run it under plain Node, which doesn't resolve the `@/`
// alias), and a component reachable from client-bundled code can't import
// anything through this domain's own `import 'server-only'`-guarded barrel
// (issue #196).
export function shortTitleOrTitle(document: ShortTitled): string {
	return document.shortTitle ?? document.title
}

// The one link shape for every content type: Navigation, breadcrumbs,
// previous/next and the Sitemap.
export function toLink(
	document: { readonly id: string; readonly url: string } & ShortTitled,
): NavigationLink {
	return { id: document.id, url: document.url, title: shortTitleOrTitle(document) }
}

// The brand wordmark (PRODUCT.md): the site name and the tagline of a
// Strang together.
export function siteWordmark(siteName: string, tagline: string): string {
	return `${siteName} · ${tagline}`
}
