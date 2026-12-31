'use client'

import { cn } from 'cn'
import * as React from 'react'

import type { Scene } from '@/lib/content'
import { isOfKind, type KarteiKind } from '@/lib/schaubild'

import { fitWords } from './fit-words'
import { type Look, wordsOnInk } from './kartei-look'
import { SceneNode } from './scene-node'
import { isLabelReadable } from './type-size'

interface BlattProps {
	scene: Scene
	imageBase: string
	look?: Look
	// How large the sheet stands on the screen, 1 being its own size. Labels too small to
	// read at that size are left out; without it, every label is drawn.
	scale?: number
	// What comes forward while the rest steps back: a kind of node, or nodes by their IDs.
	emphasis?: KarteiKind | readonly string[]
	// The IDs of the nodes that are to be seen; without it, all are. The others keep their place
	// in the drawing.
	drawn?: readonly string[]
	// What steps back stands without its words.
	isCloseUp?: boolean
	// The IDs of nodes that are seen with their words, whatever the rest says. The same array on every
	// step of a drag.
	lit?: readonly string[]
}

interface ZeichnungProps extends Omit<React.ComponentProps<'svg'>, 'scale'>, BlattProps {
	// What the drawing shows, for a reader who can't see it. Without one the drawing is
	// decoration: its title stands beside it.
	label?: string
}

function isEmphasised(node: Scene['nodes'][number], emphasis: KarteiKind | ReadonlySet<string>) {
	return typeof emphasis === 'string' ? isOfKind(node, emphasis) : emphasis.has(node.id)
}

// The sheet with everything on it. Moving it changes nothing in here.
// eslint-disable-next-line restrictions/memoization-syntax -- measured on Abbildung 5-3 in the dev build: a step of a drag takes 5ms with it, 78ms without
const Blatt = React.memo(function Blatt({
	scene,
	imageBase,
	look = 'kartei',
	scale,
	emphasis,
	drawn,
	isCloseUp = false,
	lit,
}: BlattProps) {
	const { width, height, background, nodes } = scene
	const drawnIds = drawn && new Set(drawn)
	const emphasised = typeof emphasis === 'object' ? new Set(emphasis) : emphasis
	const litIds = new Set(lit)
	const onInk = wordsOnInk(nodes)
	const sheetRef = React.useRef<SVGSVGElement>(null)

	// While the original stood here, a face can have arrived, so the switch fits all words.
	React.useLayoutEffect(() => {
		if (sheetRef.current && look === 'kartei') fitWords(sheetRef.current, { again: true })
	}, [scene, look])

	// Labels come and go with the scale and with the light, so every step can bring new ones to fit.
	React.useLayoutEffect(() => {
		if (sheetRef.current && look === 'kartei') fitWords(sheetRef.current)
	}, [look, scale, lit])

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
			{nodes.map((node) => {
				const isLit = litIds.has(node.id)
				const isFaded = !isLit && emphasised !== undefined && !isEmphasised(node, emphasised)
				const isReadable = isLit || scale === undefined || isLabelReadable(node, scale, look)
				return (
					<SceneNode
						key={node.id}
						node={node}
						look={look}
						imageBase={imageBase}
						hasLabel={isReadable && !(isCloseUp && isFaded)}
						isFaded={isFaded}
						isOnInk={onInk.has(node.id)}
						isHidden={!isLit && drawnIds !== undefined && !drawnIds.has(node.id)}
					/>
				)
			})}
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
	drawn,
	isCloseUp,
	lit,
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
			<Blatt
				scene={scene}
				imageBase={imageBase}
				look={look}
				scale={scale}
				emphasis={emphasis}
				drawn={drawn}
				isCloseUp={isCloseUp}
				lit={lit}
			/>
		</svg>
	)
}

export { Zeichnung }
