'use client'

import { cn } from 'cn'
import * as React from 'react'

import { largestScale } from '@/components/schaubild/type-size'
import { Zeichnung } from '@/components/schaubild/zeichnung'
import { ZoomLeiste } from '@/components/ui/zoom-leiste'
import type { Scene } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { usePictureZoom } from '@/lib/picture-zoom'

interface SchaubildBuehneProps {
	scene: Scene
	imageBase: string
	// What the drawing shows, for a reader who can't see it.
	label: string
	// The head of the page, which shares its row with the zoom buttons: laid over the stage,
	// they would hide a corner of the sheet for good.
	children: React.ReactNode
}

// The stage of a Schaubild (issue #360): the reader zooms with the wheel, a pinch, the buttons
// or `+` and `-`, and moves the sheet by dragging or with the arrow keys. Until the script
// has measured the stage, and without JavaScript, the whole sheet stands there with every label.
function SchaubildBuehne({ scene, imageBase, label, children }: SchaubildBuehneProps) {
	const pictureZoom = usePictureZoom({
		drawing: { width: scene.width, height: scene.height, largest: largestScale(scene.nodes) },
	})
	const { areaRef, areaProps, handleKeyDown, scale, isFitted, visible } = pictureZoom
	// The sheet follows the hand at once, the labels as soon as there is time for them. On
	// Abbildung 5-3 in the dev build, a frame of the zoom takes 17ms so and 67ms without.
	const labelScale = React.useDeferredValue(scale)

	return (
		<>
			<div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-5 py-3 md:px-6">
				{children}
				<ZoomLeiste
					pictureZoom={pictureZoom}
					hasFit
					data-pagefind-ignore=""
					onKeyDown={handleKeyDown}
					className="text-sm noscript:hidden"
				/>
			</div>
			<div
				ref={areaRef}
				data-slot="buehne"
				role="group"
				aria-label={t('schaubild.buehne')}
				className={cn(
					'relative min-h-48 flex-1 touch-none overflow-hidden outline-none select-none',
					// The focus ring lies over the sheet, which would cover one of the stage itself.
					'after:pointer-events-none after:absolute after:inset-0 after:ring-ring after:ring-inset focus-visible:after:ring-3',
					!isFitted && 'cursor-grab active:cursor-grabbing',
				)}
				{...areaProps}
				// Before the stage is measured, the keys would do nothing.
				{...(scale !== undefined && { tabIndex: 0, onKeyDown: handleKeyDown })}
			>
				<Zeichnung
					scene={scene}
					imageBase={imageBase}
					label={label}
					scale={labelScale}
					{...(visible && {
						viewBox: `${visible.x} ${visible.y} ${visible.width} ${visible.height}`,
					})}
					data-pagefind-ignore=""
					className="absolute inset-0"
				/>
			</div>
		</>
	)
}

export { SchaubildBuehne }
