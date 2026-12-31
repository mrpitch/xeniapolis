import type { MDXComponents } from 'mdx/types'
import type * as React from 'react'

import { Abbildung } from '@/components/teil/abbildung'
import { Bildraster } from '@/components/teil/bildraster'
import { Bruch } from '@/components/teil/bruch'
import { Formel } from '@/components/teil/formel'
import { Fussnote } from '@/components/teil/fussnote'
import { Kasten } from '@/components/teil/kasten'
import { Luecke } from '@/components/teil/luecke'
import { Matrix } from '@/components/teil/matrix'
import { Uebersicht } from '@/components/teil/uebersicht'
import { ViertelVerweis } from '@/components/teil/viertel-verweis'
import { Lead } from '@/components/ui/lead'
import { ViertelTeaser } from '@/components/viertel/viertel-teaser'
import type { TocEintrag } from '@/lib/content'
import { contentAssetUrl, isRelativeImagePath, resolveBodyAssetPath } from '@/lib/content'

// The registered component set (issue #35): every component a body can use
// without an import (content-layer.md). A page adds its own, local `img`
// override on top of this (bodyImageComponents below) via
// <Body components={...}>, which MDX merges with and overrides this global
// set, per document.
//
// `Lead` (issue #138) marks a body's lead paragraph, the Kartei
// Quotes-and-lead role (ui/lead.tsx); RichText (ui/rich-text.tsx) styles it
// in context. The components from teil/ (issues #312, #315, #316) set what the
// manuscript of a Teil has besides plain text.
const components: MDXComponents = {
	Abbildung,
	Bildraster,
	Bruch,
	Formel,
	Fussnote,
	Kasten,
	Lead,
	Luecke,
	Matrix,
	Uebersicht,
	ViertelTeaser,
	ViertelVerweis,
}

export function useMDXComponents(): MDXComponents {
	return components
}

// A body's relative image path (content-layer.md) is written against its
// own document's folder, not the page's URL, so it can't resolve on its
// own: resolveBodyAssetPath is the same join the loader's existence check
// and content-images.mts's copy step use, so all three can never drift
// apart on what the path means. content-images.mts copies the file to
// public/content/<that path>, so the src is /content/<that path>. An
// already-absolute src (an external URL, say) passes through unchanged.
function createBodyImage(documentId: string) {
	function BodyImage({ src, alt, ...props }: React.ComponentProps<'img'>) {
		if (typeof src !== 'string') return null
		const resolvedSrc = isRelativeImagePath(src)
			? contentAssetUrl(resolveBodyAssetPath(documentId, src))
			: src
		return <img data-slot="body-image" src={resolvedSrc} alt={alt ?? ''} {...props} />
	}
	return BodyImage
}

// Local MDX components for one document's body (issue #35): page.tsx passes
// this to <Body components={...}>, which MDX merges with and overrides the
// globally registered set (above) for that one render — the documented way
// to pass per-page data into an MDX component.
export function bodyImageComponents(documentId: string): MDXComponents {
	return { img: createBodyImage(documentId) }
}

// Gives each heading a body renders the ID of its entry in the document's own
// table of contents (toc.ts), per level and by render order alone: both walk
// the same body from top to bottom, so inline markdown in a heading can't make
// them disagree. More headings than entries means the entries are another body's,
// so it throws instead of leaving one without an anchor. A level left out keeps
// its plain heading.
export function headingAnchorComponents(
	entries: Partial<Record<'h2' | 'h3', readonly TocEintrag[]>>,
): MDXComponents {
	function withAnchors(Heading: 'h2' | 'h3', headings: readonly TocEintrag[]) {
		let index = 0
		return function AnchoredHeading(props: React.ComponentProps<'h2'>) {
			const entry = headings[index]
			index += 1
			if (!entry) {
				throw new Error(`This body renders more ${Heading} than its table of contents lists`)
			}
			return <Heading id={entry.id} {...props} />
		}
	}
	return {
		...(entries.h2 && { h2: withAnchors('h2', entries.h2) }),
		...(entries.h3 && { h3: withAnchors('h3', entries.h3) }),
	}
}
