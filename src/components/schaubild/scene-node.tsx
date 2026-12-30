import * as React from 'react'

import type { SceneNode as SceneNodeData } from '@/lib/content'

import { SceneText } from './scene-text'
import { shapeDetail, shapePath, shapeShade } from './shape-path'

interface SceneNodeProps {
	node: SceneNodeData
	// The address of the folder that holds the scene's pictures.
	imageBase: string
	// Without it, a shape stands without its words.
	hasLabel?: boolean
}

type NodeOf<Kind extends SceneNodeData['kind']> = Extract<SceneNodeData, { kind: Kind }>

interface FormProps<Kind extends SceneNodeData['kind']> {
	node: NodeOf<Kind>
	width: number
	height: number
}

// A thinner line would vanish on an embedded slide.
const MIN_LINE_WIDTH = 0.5

// How much PowerPoint darkens the shaded part of a form.
const SHADE_OPACITY = 0.2

function lineWidthOf({ lineWidth, scale }: NodeOf<'shape' | 'connector'>): number {
	return Math.max(lineWidth / scale, MIN_LINE_WIDTH)
}

// A form without an outline of its own stands as a faint dashed box, so that whoever
// checks a Draft against the original sees that something is missing here (ADR-0009).
function Shape({ node, width, height }: FormProps<'shape'>) {
	const { shape, adjust, fill, fillOpacity, line } = node
	const path = node.path ?? shapePath(shape, width, height, adjust)
	if (path === undefined) {
		return (
			<path
				d={shapePath('rect', width, height)}
				fill={fill ?? 'none'}
				fillOpacity={0.15}
				stroke={fill ?? line}
				strokeDasharray="4 4"
			/>
		)
	}
	const stroke = { stroke: line, strokeWidth: line && lineWidthOf(node) }
	const shade = fill && shapeShade(shape, width, height, adjust)
	const detail = line && shapeDetail(shape, width, height, adjust)
	return (
		<>
			<path
				d={path}
				fill={fill ?? 'none'}
				fillOpacity={fillOpacity}
				fillRule="evenodd"
				{...stroke}
			/>
			{shade && <path d={shade} fill="#000000" fillOpacity={SHADE_OPACITY * fillOpacity} />}
			{detail && <path d={detail} fill="none" {...stroke} />}
		</>
	)
}

// An arrow head at the origin that points right.
function ArrowHead({
	x,
	y,
	angle,
	size,
	fill,
}: Record<'x' | 'y' | 'angle' | 'size', number> & { fill: string }) {
	return (
		<path
			d={`M0,0L${-size},${-size / 2}V${size / 2}Z`}
			transform={`translate(${x} ${y}) rotate(${angle})`}
			fill={fill}
		/>
	)
}

// Straight from corner to corner. The heads are paths, not markers: a marker needs an ID,
// and a scene can stand on a page twice.
function Connector({ node, width, height }: FormProps<'connector'>) {
	const lineWidth = lineWidthOf(node)
	const size = Math.max(lineWidth * 3, 4)
	const angle = (Math.atan2(height, width) * 180) / Math.PI
	return (
		<>
			<line x2={width} y2={height} stroke={node.line} strokeWidth={lineWidth} />
			{node.arrowStart && (
				<ArrowHead x={0} y={0} angle={angle + 180} size={size} fill={node.line} />
			)}
			{node.arrowEnd && (
				<ArrowHead x={width} y={height} angle={angle} size={size} fill={node.line} />
			)}
		</>
	)
}

// One node of a scene in the original look: the author's forms, colours and typefaces
// (issue #359). The one place that draws a node, for the stage and every other picture of a
// Schaubild. It is drawn in the size it has on its own slide and then scaled, so that the
// type of an embedded slide keeps its proportions; a flip turns the form, never its words.
// eslint-disable-next-line restrictions/memoization-syntax -- measured on Abbildung 5-3 in the dev build: a step of the zoom takes 19ms with it, 83ms without
const SceneNode = React.memo(function SceneNode({
	node,
	imageBase,
	hasLabel = true,
}: SceneNodeProps) {
	const { x, y, rotation, flipH, flipV, scale } = node
	const width = node.width / scale
	const height = node.height / scale
	const place = [
		`translate(${x} ${y})`,
		scale !== 1 && `scale(${scale})`,
		rotation !== 0 && `rotate(${rotation} ${width / 2} ${height / 2})`,
	]
	const flip = [
		`translate(${flipH ? width : 0} ${flipV ? height : 0})`,
		`scale(${flipH ? -1 : 1} ${flipV ? -1 : 1})`,
	]

	return (
		<g data-slot="scene-node" data-node={node.id} transform={place.filter(Boolean).join(' ')}>
			<g transform={flipH || flipV ? flip.join(' ') : undefined}>
				{node.kind === 'shape' && <Shape node={node} width={width} height={height} />}
				{node.kind === 'connector' && <Connector node={node} width={width} height={height} />}
				{node.kind === 'image' && (
					<image
						href={`${imageBase}/${node.src}`}
						width={width}
						height={height}
						preserveAspectRatio="none"
					/>
				)}
				{node.kind === 'frame' && node.background && (
					<rect width={width} height={height} fill={node.background} />
				)}
			</g>
			{hasLabel && node.kind === 'shape' && node.text && (
				<SceneText text={node.text} width={width} height={height} />
			)}
		</g>
	)
})

export { SceneNode }
