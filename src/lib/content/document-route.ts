import { contentGraph } from './graph'
import type { KindMap, ResolvedDocument } from './types'
import type { AreaKind } from './urls'
import { areaUrlOf } from './urls'

// A document's URL as its path segments, for a route's generateStaticParams:
// the params come from the URL the graph built (ADR-0003), never from
// splitting a document ID.
export function urlSegments(url: string): string[] {
	return url.split('/').filter(Boolean)
}

// The reverse, for a route's own params: the segments of a requested URL back
// into the URL `resolveUrl` expects.
export function urlFromSegments(segments: readonly string[]): string {
	return `/${segments.join('/')}`
}

// A document's URL as the segments below its type's area: what a dedicated
// route's generateStaticParams turns into its params, since the route's folder
// already is the area's address.
export function routeSegments(kind: AreaKind, url: string): string[] {
	return urlSegments(url).slice(urlSegments(areaUrlOf(kind)).length)
}

// The reverse of routeSegments: the document of any type at these segments
// below the area `kind` is addressed in, for a route that serves every type
// sharing that area's address space (ADR-0007's `/wissensstadt/bibliothek/{slug}`).
export function resolveInAreaOf(
	kind: AreaKind,
	...segments: string[]
): ResolvedDocument | undefined {
	return contentGraph().resolveUrl(urlFromSegments([...urlSegments(areaUrlOf(kind)), ...segments]))
}

// A dedicated route's document: the one resolveInAreaOf finds for its params,
// if it is of the route's own `kind`. Another type at that URL, or none, is
// undefined; the route turns that into a 404.
export function findDocument<K extends AreaKind>(
	kind: K,
	...segments: string[]
): KindMap[K] | undefined {
	const resolved = resolveInAreaOf(kind, ...segments)
	return resolved?.kind === kind ? (resolved.document as KindMap[K]) : undefined
}
