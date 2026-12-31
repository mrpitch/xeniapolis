import { cn } from 'cn'
import type * as React from 'react'

import type { SceneNode, SchaubildVerweis } from '@/lib/content'
import { t } from '@/lib/dictionary'
import type { Point, Size } from '@/lib/picture-zoom'

interface VerweisMarkenProps extends Omit<React.ComponentProps<'ul'>, 'onSelect'> {
	nodes: readonly SceneNode[]
	verweise: readonly SchaubildVerweis[]
	// The key of the picked one.
	selected?: string
	onSelect: (key: string, nodeId: string) => void
	// The part of the sheet the stage shows, and its scale (usePictureZoom).
	visible: Point & Size
	scale: number
}

interface MarkeProps extends Size {
	verweis: SchaubildVerweis
	nodeId: string
	isSelected: boolean
	onSelect: (key: string, nodeId: string) => void
}

function Marke({
	verweis: { key, text },
	nodeId,
	isSelected,
	onSelect,
	width,
	height,
}: MarkeProps) {
	function handleClick() {
		onSelect(key, nodeId)
	}

	return (
		<button
			type="button"
			aria-pressed={isSelected}
			aria-label={t('schaubild.verweis.marke', { text })}
			title={text}
			onClick={handleClick}
			className="group/verweis pointer-events-auto absolute flex min-h-6 min-w-6 -translate-1/2 cursor-pointer items-center justify-center outline-none"
		>
			<span
				className="block shrink-0 rounded-xs border-2 border-primary ring-2 ring-background group-hover/verweis:bg-primary/15 group-focus-visible/verweis:ring-4 group-focus-visible/verweis:ring-ring group-aria-pressed/verweis:border-4 group-aria-pressed/verweis:bg-primary/15"
				style={{ width, height }}
			/>
		</button>
	)
}

// The outlines of the labels that stand on another Schaubild too (issue #367), each a button. They
// lie over the drawing, because it is one picture for a screen reader. An outline keeps to its
// label at every zoom, and its button never gets smaller than 24px, so a finger can hit it.
function VerweisMarken({
	nodes,
	verweise,
	selected,
	onSelect: handleSelect,
	visible,
	scale,
	className,
	...props
}: VerweisMarkenProps) {
	const verweisByNode = new Map(
		verweise.flatMap((verweis) => verweis.nodeIds.map((id) => [id, verweis] as const)),
	)

	return (
		<ul
			data-slot="verweis-marken"
			data-pagefind-ignore=""
			aria-label={t('schaubild.verweise.marken')}
			// `clip`, not `hidden`: the focus on a label at the edge must not scroll the sheet.
			className={cn('pointer-events-none absolute inset-0 overflow-clip', className)}
			{...props}
		>
			{nodes.map(({ id, x, y, width, height, rotation }) => {
				const verweis = verweisByNode.get(id)
				if (!verweis) return null
				const left = (x + width / 2 - visible.x) * scale
				const top = (y + height / 2 - visible.y) * scale
				// Its outermost point at any rotation.
				const reach = (Math.hypot(width, height) / 2) * scale
				const isInView =
					left > -reach &&
					top > -reach &&
					left < visible.width * scale + reach &&
					top < visible.height * scale + reach
				if (!isInView) return null
				return (
					<li
						key={id}
						// With the focus, an outline stands above the legend.
						className="absolute size-0 has-focus-visible:z-10"
						style={{ left, top, rotate: `${rotation}deg` }}
					>
						<Marke
							verweis={verweis}
							nodeId={id}
							isSelected={verweis.key === selected}
							onSelect={handleSelect}
							width={width * scale}
							height={height * scale}
						/>
					</li>
				)
			})}
		</ul>
	)
}

export { VerweisMarken }
