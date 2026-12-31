import { toLine } from './body-tree'
import type { SchaubildStelle } from './types'

// The address of a sentence in a Teil (issue #372): its section and a text fragment of the
// words that find it, which the browser scrolls to and marks. One that knows no text
// fragments, or doesn't find the words, stays at the section.
export function satzUrl(sectionUrl: string, suchworte: string): string {
	// A hyphen is part of the syntax of a text fragment, and encodeURIComponent leaves it.
	const text = encodeURIComponent(toLine(suchworte)).replaceAll('-', '%2D')
	return `${sectionUrl}${sectionUrl.includes('#') ? '' : '#'}:~:text=${text}`
}

// The place in a Teil below this heading, or in the Teil itself without one. With `suchworte`
// it is the sentence there that these words find.
export function stelleOf(
	teilUrl: string,
	heading?: { id: string; title: string },
	suchworte?: string,
): SchaubildStelle {
	const url = heading ? `${teilUrl}#${heading.id}` : teilUrl
	return {
		...(heading && { title: heading.title, anchor: heading.id }),
		url: suchworte === undefined ? url : satzUrl(url, suchworte),
	}
}
