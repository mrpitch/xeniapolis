'use client'

import { cn } from 'cn'
import * as React from 'react'

import type { Scene } from '@/lib/content'
import { isOfKind, type KarteiKind } from '@/lib/schaubild'

import { fitWords } from './fit-words'
import type { Look } from './kartei-look'
import { SceneNode } from './scene-node'
import { isLabelReadable } from './type-size'

interface BlattProps {
	scene: Scene
	imageBase: string
	look?: Look
	// How large the sheet stands on the screen, 1 being its own size. Labels too small to
	// read at that size are left out; without it, every label is drawn.
	scale?: number
	// The kind of node that comes forward while the rest steps back.
	emphasis?: KarteiKind
}

interface ZeichnungProps extends Omit<React.ComponentProps<'svg'>, 'scale'>, BlattProps {
	// What the drawing shows, for a reader who can't see it. Without one the drawing is
	// decoration: its title stands beside it.
	label?: string
}

// The sheet with everything on it. Moving it changes nothing in here.
// eslint-disable-next-line restrictions/memoization-syntax -- measured on Abbildung 5-3 in the dev build: a step of a drag takes 5ms with it, 78ms without
const Blatt = React.memo(function Blatt({
	scene,
	imageBase,
	look = 'kartei',
	scale,
	emphasis,
}: BlattProps) {
	const { width, height, background, nodes } = scene
	const sheetRef = React.useRef<SVGSVGElement>(null)

	// While the original stood here, a face can have arrived, so the switch fits all words.
	React.useLayoutEffect(() => {
		if (sheetRef.current && look === 'kartei') fitWords(sheetRef.current, { again: true })
	}, [scene, look])

	// Labels come and go with the scale, so every step can bring new ones to fit.
	React.useLayoutEffect(() => {
		if (sheetRef.current && look === 'kartei') fitWords(sheetRef.current)
	}, [look, scale])

	// A face that arrives late has other widths than the one that stood in for it.
	React.useEffect(() => {
		const sheet = sheetRef.current
		if (!sheet || look !== 'kartei') return
		function handleFonts() {
			if (sheet) fitWords(sheet, { again: true })
		}
		document.fonts.addEventListener('loadingdone', handleFonts)
		return () => document.fonts.removeEventListener('loadingdone', handleFonts)
	}, [look])

	return (
		<svg ref={sheetRef} aria-hidden="true" width={width} height={height}>
			<rect
				width={width}
				height={height}
				{...(look === 'kartei' ? { className: 'fill-background' } : { fill: background })}
			/>
			{nodes.map((node) => (
				<SceneNode
					key={node.id}
					node={node}
					look={look}
					imageBase={imageBase}
					hasLabel={scale === undefined || isLabelReadable(node, scale, look)}
					isFaded={emphasis !== undefined && !isOfKind(node, emphasis)}
				/>
			))}
		</svg>
	)
})

// A Client Component as a whole, because its words are measured where it stands, on the stage
// and in a still picture alike. The whole sheet of a scene in the Kartei look unless `look` says otherwise, fitted into the box it stands in without a script; another
// `viewBox` shows a part of it. The inner <svg> cuts off what reaches over the edge of the
// sheet, as PowerPoint does. Its words are no text to read one after the other, so a screen
// reader gets the description.
function Zeichnung({
	scene,
	imageBase,
	look,
	label,
	scale,
	emphasis,
	className,
	...props
}: ZeichnungProps) {
	return (
		<svg
			data-slot="zeichnung"
			{...(label === undefined ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}
			viewBox={`0 0 ${scene.width} ${scene.height}`}
			className={cn('size-full', className)}
			{...props}
		>
			<Blatt scene={scene} imageBase={imageBase} look={look} scale={scale} emphasis={emphasis} />
		</svg>
	)
}

export { Zeichnung }
