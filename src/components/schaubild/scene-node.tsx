import { cn } from 'cn'
import * as React from 'react'

import type { SceneNode as SceneNodeData } from '@/lib/content'
import { wordsOf } from '@/lib/schaubild'

import type { KarteiLook, Look } from './kartei-look'
import { karteiLook } from './kartei-look'
import { SceneText } from './scene-text'
import { isBoundByOutline, shapeDetail, shapePath, shapeShade, wordInsets } from './shape-path'

interface SceneNodeProps {
	node: SceneNodeData
	look: Look
	// The address of the folder that holds the scene's pictures.
	imageBase: string
	// Without it, a shape stands without its words.
	hasLabel?: boolean
	// It steps back behind the kind the reader picked in the legend or behind what a Blickpunkt
	// speaks of.
	isFaded?: boolean
	// Its words have no ground of their own and lie on a black form (wordsOnInk).
	isOnInk?: boolean
	// It is not to be seen yet at this Blickpunkt.
	isHidden?: boolean
}

type NodeOf<Kind extends SceneNodeData['kind']> = Extract<SceneNodeData, { kind: Kind }>

interface FormProps<Kind extends SceneNodeData['kind']> {
	node: NodeOf<Kind>
	width: number
	height: number
	// Undefined for the original drawing.
	kartei?: KarteiLook
}

// A thinner line would vanish on an embedded slide.
const MIN_LINE_WIDTH = 0.5

// How much PowerPoint darkens the shaded part of a form.
const SHADE_OPACITY = 0.2

type LineNode = NodeOf<'shape' | 'connector'>
type Paint = Pick<React.SVGProps<SVGPathElement>, 'className' | 'fill' | 'stroke' | 'strokeWidth'>

function fillOf(fill: string | undefined, kartei?: KarteiLook): Paint {
	return kartei ? { className: kartei.fill ?? 'fill-none' } : { fill: fill ?? 'none' }
}

function lineOf(node: LineNode, kartei?: KarteiLook): Paint | undefined {
	const width = kartei?.lineWidth ?? node.lineWidth
	const strokeWidth = Math.max(width / node.scale, MIN_LINE_WIDTH)
	if (!kartei) return node.line ? { stroke: node.line, strokeWidth } : undefined
	// Words without a ground get no line that the original doesn't have.
	const own = kartei.fill && kartei.line
	const className = own ?? (node.line && (kartei.edge ?? kartei.line))
	return className ? { className, strokeWidth } : undefined
}

// A form without an outline of its own stands as a faint dashed box, so that whoever
// checks a Draft against the original sees that something is missing here (ADR-0009).
function Shape({ node, width, height, kartei }: FormProps<'shape'>) {
	const { shape, adjust } = node
	const path = node.path ?? shapePath(shape, width, height, adjust)
	const fill = fillOf(node.fill, kartei)
	if (path === undefined) {
		return (
			<path
				d={shapePath('rect', width, height)}
				{...fill}
				{...(kartei
					? { className: cn(fill.className, 'stroke-foreground') }
					: { stroke: node.fill ?? node.line })}
				fillOpacity={0.15}
				strokeDasharray="4 4"
			/>
		)
	}
	// The colour of the words was chosen for the ground of the kind, not for what shines through.
	const fillOpacity = kartei && wordsOf(node) ? 1 : node.fillOpacity
	const line = lineOf(node, kartei)
	const shade = node.fill && shapeShade(shape, width, height, adjust)
	// The inner lines belong to the form, not to its kind, so they follow the original.
	const detail = node.line && shapeDetail(shape, width, height, adjust)
	return (
		<>
			<path
				d={path}
				{...fill}
				{...line}
				className={kartei && cn(fill.className, line?.className)}
				fillOpacity={fillOpacity}
				fillRule="evenodd"
			/>
			{shade && <path d={shade} fill="#000000" fillOpacity={SHADE_OPACITY * fillOpacity} />}
			{detail && <path d={detail} fill="none" {...line} />}
		</>
	)
}

// An arrow head at the origin that points right.
function ArrowHead({
	x,
	y,
	angle,
	size,
	...props
}: Record<'x' | 'y' | 'angle' | 'size', number> & Paint) {
	return (
		<path
			d={`M0,0L${-size},${-size / 2}V${size / 2}Z`}
			transform={`translate(${x} ${y}) rotate(${angle})`}
			{...props}
		/>
	)
}

// Straight from corner to corner. The heads are paths, not markers: a marker needs an ID,
// and a scene can stand on a page twice.
function Connector({ node, width, height, kartei }: FormProps<'connector'>) {
	const line = lineOf(node, kartei)
	const size = Math.max(Number(line?.strokeWidth) * 3, 4)
	const head = kartei ? { className: 'fill-foreground' } : { fill: node.line }
	const angle = (Math.atan2(height, width) * 180) / Math.PI
	return (
		<>
			<line x2={width} y2={height} {...line} />
			{node.arrowStart && <ArrowHead x={0} y={0} angle={angle + 180} size={size} {...head} />}
			{node.arrowEnd && <ArrowHead x={width} y={height} angle={angle} size={size} {...head} />}
		</>
	)
}

// One node of a scene, in the author's colours and typefaces (issue #359) or in those of the
// Kartei (issue #361). Form, words and place are the same in both (ADR-0009). The one place that draws a node, for the stage and every other picture of a
// Schaubild. It is drawn in the size it has on its own slide and then scaled, so that the
// type of an embedded slide keeps its proportions; a flip turns the form, never its words.
// eslint-disable-next-line restrictions/memoization-syntax -- measured on Abbildung 5-3 in the dev build: a step of the zoom takes 19ms with it, 83ms without
const SceneNode = React.memo(function SceneNode({
	node,
	look,
	imageBase,
	hasLabel = true,
	isFaded = false,
	isOnInk = false,
	isHidden = false,
}: SceneNodeProps) {
	const { x, y, rotation, flipH, flipV, scale } = node
	const width = node.width / scale
	const height = node.height / scale
	const kartei = look === 'kartei' ? karteiLook(node, isOnInk) : undefined
	const [left, top, right, bottom] =
		node.kind === 'shape' ? wordInsets(node.shape, width, height, node.adjust) : [0, 0, 0, 0]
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
		<g
			data-slot="scene-node"
			data-node={node.id}
			transform={place.filter(Boolean).join(' ')}
			className={cn(isFaded && 'opacity-15', isHidden && 'invisible') || undefined}
		>
			<g transform={flipH || flipV ? flip.join(' ') : undefined}>
				{node.kind === 'shape' && (
					<Shape node={node} width={width} height={height} kartei={kartei} />
				)}
				{node.kind === 'connector' && (
					<Connector node={node} width={width} height={height} kartei={kartei} />
				)}
				{node.kind === 'image' && (
					<image
						href={`${imageBase}/${node.src}`}
						width={width}
						height={height}
						preserveAspectRatio="none"
						// eslint-disable-next-line restrictions/dark-variant-classes -- a filter, not a colour: no token darkens the white ground of a picture
						className={kartei && 'contrast-85 grayscale dark:brightness-75'}
					/>
				)}
				{node.kind === 'frame' && node.background && (
					<rect
						width={width}
						height={height}
						{...(kartei
							? { className: cn(kartei.fill, kartei.line), strokeWidth: kartei.lineWidth }
							: { fill: node.background })}
					/>
				)}
			</g>
			{hasLabel && node.kind === 'shape' && node.text && (
				<SceneText
					text={node.text}
					width={width}
					height={height}
					kartei={kartei}
					fitTo={isBoundByOutline(node.shape) ? 'outline' : 'box'}
					// The words stay as they are in a flipped form, but their place moves with it.
					formInsets={[
						flipH ? right : left,
						flipV ? bottom : top,
						flipH ? left : right,
						flipV ? top : bottom,
					]}
				/>
			)}
		</g>
	)
})

export { SceneNode }
