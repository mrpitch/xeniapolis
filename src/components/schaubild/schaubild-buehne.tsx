'use client'

import { cn } from 'cn'
import * as React from 'react'

import { BlattPlan } from '@/components/schaubild/blatt-plan'
import type { KarteiKind } from '@/components/schaubild/kartei-kind'
import type { Look } from '@/components/schaubild/kartei-look'
import { Legende } from '@/components/schaubild/legende'
import { LookSwitch } from '@/components/schaubild/look-switch'
import type { Miniatur } from '@/components/schaubild/miniatur-marken'
import { MiniaturMarken } from '@/components/schaubild/miniatur-marken'
import { largestScale } from '@/components/schaubild/type-size'
import { Zeichnung } from '@/components/schaubild/zeichnung'
import { ZoomLeiste } from '@/components/ui/zoom-leiste'
import type { Scene } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { usePictureZoom } from '@/lib/picture-zoom'

interface SchaubildBuehneProps {
	scene: Scene
	// The same without what the plan can't show. Made once by the page, like `kinds`.
	still: Scene
	imageBase: string
	// What the drawing shows, for a reader who can't see it.
	label: string
	// The head of the page, which shares its row with the zoom buttons: laid over the stage,
	// they would hide a corner of the sheet for good.
	children: React.ReactNode
	// The kinds of nodes in the scene, for the legend. Found once by the page, not on every step
	// of a drag.
	kinds: readonly KarteiKind[]
	// The embedded slides on the sheet that are Schaubilder of their own.
	miniaturen?: readonly Miniatur[]
	// What stands next to the stage.
	beside?: React.ReactNode
}

// The stage of a Schaubild (issue #360): the reader zooms with the wheel, a pinch, the buttons
// or `+` and `-`, and moves the sheet by dragging or with the arrow keys. Until the script
// has measured the stage, and without JavaScript, the whole sheet stands there with every label.
// A switch changes between the Kartei drawing and the original one (issue #361). A tag on each
// miniature leads to its own page (issue #366). The legend brings one kind of shape forward
// (issue #362). While the reader is zoomed in, a plan shows which part is in view (issue #363).
function SchaubildBuehne({
	scene,
	still,
	imageBase,
	label,
	children,
	kinds,
	miniaturen = [],
	beside,
}: SchaubildBuehneProps) {
	// The Kartei drawing first (ADR-0009).
	const [look, handleLookChange] = React.useState<Look>('kartei')
	const [kind, handleKindChange] = React.useState<KarteiKind>()
	// The signs are those of the Kartei drawing, so the original has no legend and shows all.
	const hasLegende = look === 'kartei'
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
				<div
					data-pagefind-ignore=""
					className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm noscript:hidden"
				>
					<LookSwitch look={look} onLookChange={handleLookChange} />
					<ZoomLeiste pictureZoom={pictureZoom} hasFit onKeyDown={handleKeyDown} />
				</div>
			</div>
			<div className="flex min-h-0 flex-1 flex-col lg:flex-row">
				<div className="relative isolate flex min-h-48 min-w-0 flex-1">
					<div
						ref={areaRef}
						data-slot="buehne"
						role="group"
						aria-label={t('schaubild.buehne')}
						className={cn(
							'relative min-w-0 flex-1 touch-none overflow-hidden outline-none select-none',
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
							look={look}
							scale={labelScale}
							emphasis={hasLegende ? kind : undefined}
							{...(visible && {
								viewBox: `${visible.x} ${visible.y} ${visible.width} ${visible.height}`,
							})}
							data-pagefind-ignore=""
							className="absolute inset-0"
						/>
						{visible && scale !== undefined && (
							<MiniaturMarken miniaturen={miniaturen} visible={visible} scale={scale} />
						)}
						{visible && (
							<BlattPlan
								still={still}
								imageBase={imageBase}
								look={look}
								visible={visible}
								// Drawn before the first zoom, which would wait for it otherwise. Invisible, not
								// hidden: its words are measured to fit their forms.
								className={cn(isFitted && 'invisible')}
							/>
						)}
					</div>
					{/* Beside the zoom area, not in it: there the wheel, a drag and the arrow keys move the sheet. */}
					<Legende
						kinds={kinds}
						kind={kind}
						onKindChange={handleKindChange}
						// Still mounted, so that it is as open as before when the Kartei drawing is back.
						className={cn(!hasLegende && 'hidden')}
					/>
				</div>
				{beside}
			</div>
		</>
	)
}

export { SchaubildBuehne }
