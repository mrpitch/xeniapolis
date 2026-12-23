import { extractRelativeImages, isRelativeImagePath } from './body'
import { isGap, listNodes, parseBody, textOf } from './body-tree'
import { BODY_FIELD, BODY_IMAGE_FIELD, ContentValidationError } from './errors'
import { readingTimeOf } from './reading-time'
import { extractOutline, hasOpeningGap } from './toc'
import type { TeilText } from './types'

// What a Teil's text says about itself (ADR-0008), never written in
// frontmatter. A gap is a `<Luecke>`. A translation has its own
// (translation.ts). `file` is the file holding the text.
export function measureTeilText(file: string, body: string): TeilText {
	const tree = parseBody(file, body)
	const wordCount = textOf(tree)
		.split(/\s+/)
		.filter((word) => /[\p{L}\p{N}]/u.test(word)).length
	return {
		wordCount,
		readingTimeMinutes: readingTimeOf(wordCount),
		outline: extractOutline(file, body),
		hasOpeningGap: hasOpeningGap(file, body),
		gapCount: listNodes(tree).filter(isGap).length,
	}
}

// MDX passes a literal tag by the page's own components, so an `<h2>` would get
// no anchor and an `<img>` no address. An image written in any way but
// `![alt](path)` would be neither checked nor copied (body.ts).
export function validateTeilMarkup(file: string, body: string): void {
	const checkedImages = new Set(extractRelativeImages(body))
	for (const { type, name, url } of listNodes(parseBody(file, body))) {
		if (name === 'h2' || name === 'h3') {
			throw new ContentValidationError(
				file,
				BODY_FIELD,
				`has a literal <${name}>, which gets no anchor: write it as "## …" or "### …"`,
			)
		}
		const isUnchecked =
			type === 'image' && isRelativeImagePath(url ?? '') && !checkedImages.has(url ?? '')
		if (name === 'img' || type === 'imageReference' || isUnchecked) {
			throw new ContentValidationError(
				file,
				BODY_IMAGE_FIELD,
				'has an image the build would not copy: write it as ![alt](path)',
			)
		}
	}
}
