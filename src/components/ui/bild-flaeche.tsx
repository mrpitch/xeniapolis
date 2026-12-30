import { cn } from 'cn'
import type * as React from 'react'

import type { PictureZoom } from '@/lib/picture-zoom'

interface BildFlaecheProps extends React.ComponentProps<'div'> {
	pictureZoom: Pick<PictureZoom, 'areaRef' | 'areaProps' | 'isFitted' | 'pictureStyle'>
	// The ID of the picture in it, for `aria-describedby`.
	pictureId?: string
	// The one <img>, alone or as a body renders it.
	children: React.ReactNode
}

// The area in which `usePictureZoom` zooms and moves a picture. Its padding is the space around
// the whole picture; an enlarged one fills it to its edges.
function BildFlaeche({ pictureZoom, pictureId, className, children, ...props }: BildFlaecheProps) {
	const { areaRef, areaProps, isFitted, pictureStyle } = pictureZoom
	return (
		<div
			ref={areaRef}
			data-slot="bild-flaeche"
			className={cn(
				'relative touch-none overflow-hidden select-none',
				!isFitted && 'cursor-grab active:cursor-grabbing',
				className,
			)}
			{...areaProps}
			{...props}
		>
			<div
				id={pictureId}
				style={pictureStyle}
				className={cn(
					'pointer-events-none absolute top-1/2 left-1/2 bg-card ring-1 ring-border [&_img]:size-full [&_img]:max-w-none [&_p]:contents',
					!pictureStyle && 'invisible',
				)}
			>
				{children}
			</div>
		</div>
	)
}

export { BildFlaeche }
