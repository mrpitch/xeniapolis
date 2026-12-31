import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'
import type * as React from 'react'

import type { Look } from '@/components/schaubild/kartei-look'
import { planCorner } from '@/components/schaubild/plan-corner'
import { planWidth } from '@/components/schaubild/still-scene'
import { Zeichnung } from '@/components/schaubild/zeichnung'
import type { Scene } from '@/lib/content'
import type { Box } from '@/lib/picture-zoom'

// A card on the stage, or a small picture in a row of controls: one cva for each part that
// differs between the two.
const blattPlanVariants = cva('flex', {
	variants: {
		layout: {
			karte:
				'pointer-events-none absolute right-2 left-1/2 justify-end pl-2 data-[corner=bottom]:bottom-2 data-[corner=top]:top-2',
			zeile: '',
		},
	},
	defaultVariants: { layout: 'karte' },
})

const blattPlanCardVariants = cva('border bg-card', {
	variants: {
		layout: {
			karte: 'pointer-events-auto max-w-full rounded-lg p-1',
			zeile: 'flex h-11 items-center rounded-sm p-0.5',
		},
	},
	defaultVariants: { layout: 'karte' },
})

const blattPlanSheetVariants = cva('relative', {
	variants: { layout: { karte: 'max-w-full', zeile: '' } },
	defaultVariants: { layout: 'karte' },
})

interface BlattPlanProps
	extends React.ComponentProps<'div'>, VariantProps<typeof blattPlanVariants> {
	// The scene without what the plan can't show (still-scene.ts). The same object on every
	// step of a drag, or the plan is drawn anew each time.
	still: Scene
	imageBase: string
	look: Look
	// The part of the sheet the stage shows (usePictureZoom).
	visible: Box
	// The part of the sheet the current Blickpunkt frames, filled with Petrol.
	framed?: Box
	// The card itself, without the space around it.
	cardRef?: React.Ref<HTMLDivElement>
}

// The most room for the sheet in a row of controls, in pixels: a slide of 16:9 fills it.
const LINE_SIZE = { width: 68, height: 38 }

function percent(part: number, whole: number): string {
	return `${(part / whole) * 100}%`
}

// One side of the mark: its middle and its length. The stage can reach over the edge of the
// sheet, the mark can't.
function markSide(start: number, length: number, whole: number) {
	const from = Math.max(0, start)
	const to = Math.min(whole, start + length)
	return { middle: percent((from + to) / 2, whole), length: percent(to - from, whole) }
}

// The plan of the whole sheet with a mark around the part in view (issue #363). It lies in
// the bottom right corner of the stage and ends at the middle, up to which the legend reaches,
// so the two never meet. The sheet stops at its edge, so with its own bottom right corner in
// view the plan moves to the top, or it would hide that corner at every zoom. It lies in the
// zoom area: the wheel and a drag on it move the sheet, and a tag below it takes no click. A narrow
// stage has no room for it, so there it stands among the controls, as high as a button (issue #374).
function BlattPlan({
	still,
	imageBase,
	look,
	visible,
	framed,
	layout,
	cardRef,
	className,
	...props
}: BlattPlanProps) {
	const { width, height } = still
	const across = markSide(visible.x, visible.width, width)
	const down = markSide(visible.y, visible.height, height)

	return (
		<div
			data-slot="blatt-plan"
			data-corner={planCorner(visible, still)}
			aria-hidden="true"
			data-pagefind-ignore=""
			className={cn(blattPlanVariants({ layout }), className)}
			{...props}
		>
			<div ref={cardRef} className={cn(blattPlanCardVariants({ layout }))}>
				<div
					className={cn(blattPlanSheetVariants({ layout }))}
					style={{
						width:
							layout === 'zeile'
								? Math.min(LINE_SIZE.width, (LINE_SIZE.height * width) / height)
								: planWidth(still),
						aspectRatio: `${width} / ${height}`,
					}}
				>
					<Zeichnung scene={still} imageBase={imageBase} look={look} className="absolute inset-0" />
					{framed && (
						<span
							data-slot="blatt-plan-blickpunkt"
							className="absolute min-h-1 min-w-1 bg-primary/40"
							style={{
								left: percent(framed.x, width),
								top: percent(framed.y, height),
								width: percent(framed.width, width),
								height: percent(framed.height, height),
							}}
						/>
					)}
					<span
						data-slot="blatt-plan-ausschnitt"
						// Placed by its middle, so that at a deep zoom its least size stays around the part.
						className="absolute min-h-2.5 min-w-2.5 -translate-1/2 border-2 border-foreground ring-1 ring-background"
						style={{
							left: across.middle,
							top: down.middle,
							width: across.length,
							height: down.length,
						}}
					/>
				</div>
			</div>
		</div>
	)
}

export { BlattPlan, blattPlanCardVariants, blattPlanSheetVariants, blattPlanVariants }
