import { cn } from 'cn'
import type * as React from 'react'

import type { Scene } from '@/lib/content'

import { SceneNode } from './scene-node'

interface ZeichnungProps extends React.ComponentProps<'svg'> {
	scene: Scene
	imageBase: string
	// What the drawing shows, for a reader who can't see it. Without one the drawing is
	// decoration: its title stands beside it.
	label?: string
}

// The whole sheet of a scene, fitted into the box it stands in without a script. The
// inner <svg> cuts off what reaches over the edge of the sheet, as PowerPoint does. Its
// words are no text to read one after the other, so a screen reader gets the description.
function Zeichnung({ scene, imageBase, label, className, ...props }: ZeichnungProps) {
	const { width, height, background, nodes } = scene
	return (
		<svg
			data-slot="zeichnung"
			{...(label === undefined ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}
			viewBox={`0 0 ${width} ${height}`}
			className={cn('size-full', className)}
			{...props}
		>
			<svg aria-hidden="true" width={width} height={height}>
				<rect width={width} height={height} fill={background} />
				{nodes.map((node) => (
					<SceneNode key={node.id} node={node} imageBase={imageBase} />
				))}
			</svg>
		</svg>
	)
}

export { Zeichnung }
