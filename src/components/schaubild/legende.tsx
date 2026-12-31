'use client'

import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'
import * as React from 'react'

import { KarteiZeichen } from '@/components/schaubild/kartei-zeichen'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { t } from '@/lib/dictionary'
import type { KarteiKind } from '@/lib/schaubild'

// A card on the stage, or a button in a row that wraps, with the signs as a line below the row:
// one cva for each part that differs between the two.
const legendeVariants = cva('noscript:hidden', {
	variants: {
		layout: {
			karte: 'pointer-events-none absolute inset-y-2 right-1/2 left-2 flex items-start pr-2',
			zeile: 'contents',
		},
	},
	defaultVariants: { layout: 'karte' },
})

const legendeCardVariants = cva('', {
	variants: {
		layout: {
			karte:
				'pointer-events-auto flex max-h-full max-w-full flex-col rounded-lg border bg-card text-card-foreground',
			zeile: 'contents',
		},
	},
	defaultVariants: { layout: 'karte' },
})

const legendeButtonVariants = cva('group/legende', {
	variants: {
		layout: {
			karte: 'h-9 w-full min-w-0 justify-between',
			zeile:
				'h-11 border-border bg-background px-2 aria-expanded:bg-muted data-picked:border-foreground data-picked:bg-secondary data-picked:text-secondary-foreground',
		},
	},
	defaultVariants: { layout: 'karte' },
})

const legendeSignsVariants = cva('', {
	variants: {
		layout: {
			karte:
				'min-h-0 w-full flex-col items-stretch overflow-y-auto overscroll-contain rounded-t-none border-0 border-t bg-card p-1',
			// Shown last, but after its button for the keyboard: that is what it unfolds.
			zeile: 'order-1 h-11 w-full overflow-x-auto',
		},
	},
	defaultVariants: { layout: 'karte' },
})

const legendeSignVariants = cva(
	'h-auto shrink-0 justify-start gap-2 border border-transparent text-foreground focus-visible:ring-inset aria-pressed:border-foreground',
	{
		variants: {
			layout: {
				karte: 'min-h-8 px-1.5 py-1 text-left whitespace-normal',
				zeile: 'h-full px-2',
			},
		},
		defaultVariants: { layout: 'karte' },
	},
)

interface LegendeProps extends React.ComponentProps<'div'>, VariantProps<typeof legendeVariants> {
	// The kinds that occur in the scene.
	kinds: readonly KarteiKind[]
	// The picked one.
	kind?: KarteiKind
	onKindChange: (kind: KarteiKind | undefined) => void
	isOpen: boolean
	onOpenChange: (isOpen: boolean) => void
	// The card itself, without the space around it.
	cardRef?: React.Ref<HTMLDivElement>
}

// The legend on a Schaubild (issue #362): the signs that occur in it, each with what it means, which
// the line of a narrow window has no room for, and a button that brings
// its kind of shape forward and, pressed again, releases it. As a card it lies over the top left
// corner of the stage and ends before the middle, where the middle of the fitted sheet is. A narrow
// stage has no corner to spare, so there it is a line above it that scrolls sideways (issue #374).
// Folded it still names the picked sign.
function Legende({
	kinds,
	kind,
	onKindChange,
	isOpen,
	onOpenChange,
	layout,
	cardRef,
	className,
	...props
}: LegendeProps) {
	const listId = React.useId()
	const isLine = layout === 'zeile'
	if (kinds.length === 0) return null

	const label = kind
		? t('schaubild.legende.gewaehlt', { zeichen: t(`schaubild.zeichen.${kind}`) })
		: t('schaubild.legende')

	function handleToggle() {
		onOpenChange(!isOpen)
	}

	function handleValueChange([next]: KarteiKind[]) {
		onKindChange(next)
	}

	return (
		<div
			data-slot="legende"
			data-pagefind-ignore=""
			className={cn(legendeVariants({ layout }), className)}
			{...props}
		>
			<div ref={cardRef} className={cn(legendeCardVariants({ layout }))}>
				<Button
					variant="ghost"
					size="lg"
					className={cn(legendeButtonVariants({ layout }))}
					aria-expanded={isOpen}
					aria-controls={isOpen ? listId : undefined}
					// The row has no room for the name of a sign, so there the button is filled.
					aria-label={isLine ? label : undefined}
					data-picked={kind ? '' : undefined}
					onClick={handleToggle}
				>
					<span className="truncate">{isLine ? t('schaubild.legende') : label}</span>
					{!isLine && (
						<Icon
							iconName="chevronDown"
							data-icon="inline-end"
							className="group-aria-expanded/legende:rotate-180"
						/>
					)}
				</Button>
				{isOpen && (
					<ToggleGroup
						id={listId}
						orientation={isLine ? 'horizontal' : 'vertical'}
						aria-label={t('schaubild.legende.zeichen')}
						value={kind ? [kind] : []}
						onValueChange={handleValueChange}
						className={cn(legendeSignsVariants({ layout }))}
					>
						{kinds.map((item) => (
							<ToggleGroupItem
								key={item}
								value={item}
								className={cn(legendeSignVariants({ layout }))}
							>
								<KarteiZeichen kind={item} />
								<span className="flex min-w-0 flex-col hyphens-auto">
									<span>{t(`schaubild.zeichen.${item}`)}</span>
									{!isLine && (
										<span className="text-xs font-normal text-muted-foreground">
											{t(`schaubild.zeichen.${item}.bedeutung`)}
										</span>
									)}
								</span>
							</ToggleGroupItem>
						))}
					</ToggleGroup>
				)}
			</div>
		</div>
	)
}

export {
	Legende,
	legendeButtonVariants,
	legendeCardVariants,
	legendeSignsVariants,
	legendeSignVariants,
	legendeVariants,
}
