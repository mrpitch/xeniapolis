import { cn } from 'cn'
import type * as React from 'react'

import { placeTags } from '@/components/schaubild/place-tags'
import { SchaubildLink } from '@/components/schaubild/schaubild-link'
import { Icon } from '@/components/ui/icons'
import { t } from '@/lib/dictionary'
import { type Box, boxOnArea } from '@/lib/picture-zoom'

// An embedded slide that is a Schaubild of its own, with its box on the sheet.
interface Miniatur extends Box {
	// The frame on the sheet: one Schaubild can lie there twice.
	id: string
	url: string
	title: string
	nummer: number
}

interface MiniaturMarkenProps extends React.ComponentProps<'ul'> {
	miniaturen: readonly Miniatur[]
	// The part of the sheet the stage shows, and its scale (usePictureZoom).
	visible: Box
	scale: number
	// Boxes on the stage, in pixels of the screen, that no tag may cover, such as the label the
	// reader has picked.
	keepClear?: readonly Box[]
}

// The size of `h-7 w-12` below.
const TAG_SIZE = { width: 48, height: 28 }

// The tags on the miniatures of a sheet (issue #366). They lie over the drawing, not in it:
// it is one picture for a screen reader, and they keep their size at every zoom.
function MiniaturMarken({
	miniaturen,
	visible,
	scale,
	keepClear = [],
	className,
	...props
}: MiniaturMarkenProps) {
	if (miniaturen.length === 0) return null

	const places = placeTags(
		miniaturen.map((miniatur) => boxOnArea(miniatur, visible, scale)),
		{ width: visible.width * scale, height: visible.height * scale },
		TAG_SIZE,
		keepClear,
	)
	return (
		<ul
			data-slot="miniatur-marken"
			data-pagefind-ignore=""
			className={cn('pointer-events-none absolute inset-0', className)}
			{...props}
		>
			{miniaturen.map(({ id, url, title, nummer }, index) => {
				const place = places[index]
				if (!place) return null
				return (
					<li
						key={id}
						// With the focus, a tag stands above the legend.
						className="absolute has-focus-visible:z-10"
						style={{ left: place.x, top: place.y }}
					>
						<SchaubildLink
							href={url}
							draggable={false}
							aria-label={t('schaubild.marke', { n: nummer, titel: title })}
							title={title}
							className="pointer-events-auto flex h-7 w-12 cursor-pointer items-center justify-center gap-1 rounded-sm border border-background bg-primary font-mono text-xs text-primary-foreground outline-none hover:bg-foreground hover:text-background focus-visible:ring-3 focus-visible:ring-ring"
						>
							{nummer}
							<Icon iconName="arrowRight" className="size-3.5" />
						</SchaubildLink>
					</li>
				)
			})}
		</ul>
	)
}

export { type Miniatur, MiniaturMarken }
