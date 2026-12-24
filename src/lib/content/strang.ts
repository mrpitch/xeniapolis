import type { LoadedContent } from './loader'
import type { StrangOrShared } from './locations'
import { ATELIER_ID, strangOfId } from './locations'

// The Stränge without published content (issue #312). The Atelier has some
// once one Werk is published; its Einstieg or its Werkgeschichte alone doesn't
// count. The Wissensstadt always counts as published: the 404 page links to
// its front page, and the root Seite can be its Startseite.
export function findUnpublishedStraenge(loaded: LoadedContent): ReadonlySet<StrangOrShared> {
	return new Set(loaded.werk.some((werk) => !werk.draft) ? [] : [ATELIER_ID])
}

// Turns every Seite of an unpublished Strang into a Draft, so the Strang has
// no page and no Sitemap entry until then, and `next dev` still shows it. Its
// other documents are Drafts already: Werke by definition, and a published Teil
// in a Draft Werk fails (werk.ts).
export function holdBackSeiten(
	loaded: LoadedContent,
	unpublished: ReadonlySet<StrangOrShared>,
): LoadedContent {
	return {
		...loaded,
		seite: loaded.seite.map((seite) =>
			unpublished.has(strangOfId(seite.id)) ? { ...seite, draft: true } : seite,
		),
	}
}
