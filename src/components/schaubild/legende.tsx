'use client'

import { cn } from 'cn'
import * as React from 'react'

import type { KarteiKind } from '@/components/schaubild/kartei-kind'
import { KarteiZeichen } from '@/components/schaubild/kartei-zeichen'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { t } from '@/lib/dictionary'

interface LegendeProps extends React.ComponentProps<'div'> {
	// The kinds that occur in the scene.
	kinds: readonly KarteiKind[]
	// The picked one.
	kind?: KarteiKind
	onKindChange: (kind: KarteiKind | undefined) => void
	// The card itself, without the space around it.
	cardRef?: React.Ref<HTMLDivElement>
}

// The legend on a Schaubild (issue #362): the signs that occur in it, each a button that brings
// its kind of shape forward and, pressed again, releases it. It lies over the top left corner of
// the stage and ends before the middle, where the middle of the fitted sheet is. It starts
// folded, and folded it still names the picked sign.
function Legende({ kinds, kind, onKindChange, cardRef, className, ...props }: LegendeProps) {
	const [isOpen, setIsOpen] = React.useState(false)
	const listId = React.useId()
	if (kinds.length === 0) return null

	function handleToggle() {
		setIsOpen((current) => !current)
	}

	function handleValueChange([next]: KarteiKind[]) {
		onKindChange(next)
	}

	return (
		<div
			data-slot="legende"
			data-pagefind-ignore=""
			className={cn(
				'pointer-events-none absolute inset-y-2 right-1/2 left-2 flex items-start pr-2 noscript:hidden',
				className,
			)}
			{...props}
		>
			<div
				ref={cardRef}
				className="pointer-events-auto flex max-h-full max-w-full flex-col rounded-lg border bg-card text-card-foreground"
			>
				<Button
					variant="ghost"
					size="lg"
					className="group/legende h-11 w-full min-w-0 justify-between lg:h-9"
					aria-expanded={isOpen}
					aria-controls={isOpen ? listId : undefined}
					onClick={handleToggle}
				>
					<span className="truncate">
						{kind
							? t('schaubild.legende.gewaehlt', { zeichen: t(`schaubild.zeichen.${kind}`) })
							: t('schaubild.legende')}
					</span>
					<Icon
						iconName="chevronDown"
						data-icon="inline-end"
						className="group-aria-expanded/legende:rotate-180"
					/>
				</Button>
				{isOpen && (
					<ToggleGroup
						id={listId}
						orientation="vertical"
						aria-label={t('schaubild.legende.zeichen')}
						value={kind ? [kind] : []}
						onValueChange={handleValueChange}
						className="min-h-0 w-full flex-col items-stretch overflow-y-auto overscroll-contain rounded-t-none border-0 border-t bg-card p-1"
					>
						{kinds.map((item) => (
							<ToggleGroupItem
								key={item}
								value={item}
								className="h-auto min-h-11 shrink-0 justify-start gap-2 border border-transparent px-1.5 py-1 text-left whitespace-normal text-foreground focus-visible:ring-inset aria-pressed:border-foreground lg:min-h-8"
							>
								<KarteiZeichen kind={item} />
								<span className="min-w-0 hyphens-auto">{t(`schaubild.zeichen.${item}`)}</span>
							</ToggleGroupItem>
						))}
					</ToggleGroup>
				)}
			</div>
		</div>
	)
}

export { Legende }
