import { cn } from 'cn'
import * as React from 'react'

import type { Scene } from '@/lib/content'

import { SceneNode } from './scene-node'
import { isLabelReadable } from './type-size'

interface BlattProps {
	scene: Scene
	imageBase: string
	// How large the sheet stands on the screen, 1 being its own size. Labels too small to
	// read at that size are left out; without it, every label is drawn.
	scale?: number
}

interface ZeichnungProps extends Omit<React.ComponentProps<'svg'>, 'scale'>, BlattProps {
	// What the drawing shows, for a reader who can't see it. Without one the drawing is
	// decoration: its title stands beside it.
	label?: string
}

// The sheet with everything on it. Moving it changes nothing in here.
// eslint-disable-next-line restrictions/memoization-syntax -- measured on Abbildung 5-3 in the dev build: a step of a drag takes 5ms with it, 78ms without
const Blatt = React.memo(function Blatt({ scene, imageBase, scale }: BlattProps) {
	const { width, height, background, nodes } = scene
	return (
		<svg aria-hidden="true" width={width} height={height}>
			<rect width={width} height={height} fill={background} />
			{nodes.map((node) => (
				<SceneNode
					key={node.id}
					node={node}
					imageBase={imageBase}
					hasLabel={scale === undefined || isLabelReadable(node, scale)}
				/>
			))}
		</svg>
	)
})

// The whole sheet of a scene, fitted into the box it stands in without a script; another
// `viewBox` shows a part of it. The inner <svg> cuts off what reaches over the edge of the
// sheet, as PowerPoint does. Its words are no text to read one after the other, so a screen
// reader gets the description.
function Zeichnung({ scene, imageBase, label, scale, className, ...props }: ZeichnungProps) {
	return (
		<svg
			data-slot="zeichnung"
			{...(label === undefined ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}
			viewBox={`0 0 ${scene.width} ${scene.height}`}
			className={cn('size-full', className)}
			{...props}
		>
			<Blatt scene={scene} imageBase={imageBase} scale={scale} />
		</svg>
	)
}

export { Zeichnung }
