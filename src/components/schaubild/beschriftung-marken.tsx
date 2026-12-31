import { cn } from 'cn'
import type * as React from 'react'

import { type OutlinePlace, placeOutline } from '@/components/schaubild/place-outline'
import type { SceneNode } from '@/lib/content'
import { t } from '@/lib/dictionary'
import type { Box, Size } from '@/lib/picture-zoom'
import type { GenannteBeschriftung } from '@/lib/schaubild'

interface BeschriftungMarkenProps extends Omit<React.ComponentProps<'div'>, 'onSelect'> {
	nodes: readonly SceneNode[]
	beschriftungen: readonly GenannteBeschriftung[]
	// The key of the chosen one.
	chosen?: string
	// The nodes that are lit, for a word of the card or for a label on the stage.
	lit: ReadonlySet<string>
	// Whether the label of a node can be chosen here.
	isActive: (node: SceneNode) => boolean
	// The label under the pointer or with the focus, by its keys; undefined once it is left.
	onPoint: (keys: readonly string[] | undefined) => void
	onSelect: (keys: readonly string[], nodeId: string) => void
	// The part of the sheet the stage shows, and its scale (usePictureZoom).
	visible: Box
	scale: number
	// The cards that lie on the stage, in pixels of the screen.
	covers?: readonly Box[]
}

// The least a button measures, so a finger can hit it (`min-h-6 min-w-6` below).
const MIN_TARGET = 24

// Whether the cards leave enough of a label to hit it. The word in the Lesekarte does the same for
// one that they don't.
function isReachable({ middle, size }: OutlinePlace, covers: readonly Box[]): boolean {
	const width = Math.max(size.width, MIN_TARGET)
	const height = Math.max(size.height, MIN_TARGET)
	const [left, top] = [middle.left - width / 2, middle.top - height / 2]
	return covers.every((cover) => {
		const free = [
			cover.x - left,
			left + width - cover.x - cover.width,
			cover.y - top,
			top + height - cover.y - cover.height,
		]
		return Math.max(...free) >= MIN_TARGET
	})
}

interface MarkeProps {
	beschriftung: GenannteBeschriftung
	nodeId: string
	isChosen: boolean
	size: Size
	onPoint: BeschriftungMarkenProps['onPoint']
	onSelect: BeschriftungMarkenProps['onSelect']
}

function Marke({
	beschriftung: { key, text },
	nodeId,
	isChosen,
	size,
	onPoint,
	onSelect,
}: MarkeProps) {
	function handleEnter() {
		onPoint([key])
	}

	function handleLeave() {
		onPoint(undefined)
	}

	function handleClick() {
		onSelect([key], nodeId)
	}

	return (
		<button
			type="button"
			aria-pressed={isChosen}
			aria-label={t('schaubild.beschriftung.marke', { text })}
			onPointerEnter={handleEnter}
			onPointerLeave={handleLeave}
			onFocus={handleEnter}
			onBlur={handleLeave}
			onClick={handleClick}
			className="pointer-events-auto absolute min-h-6 min-w-6 -translate-1/2 cursor-pointer rounded-xs outline-none focus-visible:ring-4 focus-visible:ring-ring"
			style={size}
		/>
	)
}

// The labels of the picture that the Lesegang names (issue #371), each a button that can't be seen
// until the pointer or the focus is on it, and the light on those the reader points at or has
// chosen. They lie over the drawing, because it is one picture for a screen reader.
function BeschriftungMarken({
	nodes,
	beschriftungen,
	chosen,
	lit,
	isActive,
	onPoint: handlePoint,
	onSelect: handleSelect,
	visible,
	scale,
	covers = [],
	className,
	...props
}: BeschriftungMarkenProps) {
	const beschriftungByNode = new Map(
		beschriftungen.flatMap((item) => item.nodeIds.map((id) => [id, item] as const)),
	)
	const places = nodes.flatMap((node) => {
		const beschriftung = beschriftungByNode.get(node.id)
		const place = beschriftung && placeOutline(node, visible, scale)
		return place ? [{ node, beschriftung, ...place }] : []
	})

	return (
		<div
			data-slot="beschriftung-marken"
			data-pagefind-ignore=""
			// `clip`, not `hidden`: the focus on a label at the edge must not scroll the sheet.
			className={cn('pointer-events-none absolute inset-0 overflow-clip', className)}
			{...props}
		>
			{places
				.filter(({ node }) => lit.has(node.id))
				.map(({ node, middle, size }) => (
					<span
						key={node.id}
						data-slot="beschriftung-licht"
						data-lit={node.id}
						aria-hidden="true"
						className="absolute box-content -translate-1/2 rounded-xs border-4 border-primary bg-primary/15 ring-2 ring-background"
						style={{ ...middle, ...size }}
					/>
				))}
			<ul aria-label={t('schaubild.beschriftung.marken')}>
				{places
					.filter(({ node, ...place }) => isActive(node) && isReachable(place, covers))
					.map(({ node, beschriftung, middle, size }) => (
						<li
							key={node.id}
							// With the focus, a label stands above the legend.
							className="absolute size-0 has-focus-visible:z-10"
							style={middle}
						>
							<Marke
								beschriftung={beschriftung}
								nodeId={node.id}
								isChosen={beschriftung.key === chosen}
								size={size}
								onPoint={handlePoint}
								onSelect={handleSelect}
							/>
						</li>
					))}
			</ul>
		</div>
	)
}

export { BeschriftungMarken }
