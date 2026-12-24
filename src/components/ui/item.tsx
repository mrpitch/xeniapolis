import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'
import * as React from 'react'

import { buttonVariants } from '@/components/ui/button'

const itemVariants = cva(
	'group/item flex w-full flex-wrap items-center rounded-lg border text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-safe:transition-colors motion-safe:duration-100 [a]:hover:bg-muted',
	{
		variants: {
			variant: {
				default: 'border-transparent',
				outline: 'border-border',
				muted: 'border-transparent bg-muted/50',
			},
			size: {
				default: 'gap-2.5 px-3 py-2.5',
				xs: 'gap-2 px-2.5 py-2 in-data-[slot=dropdown-menu-content]:p-0',
			},
		},
		defaultVariants: {
			variant: 'default',
			size: 'default',
		},
	},
)

function Item({
	className,
	variant = 'default',
	size = 'default',
	render,
	...props
}: useRender.ComponentProps<'div'> & VariantProps<typeof itemVariants>) {
	return useRender({
		defaultTagName: 'div',
		props: mergeProps<'div'>(
			{
				className: cn(itemVariants({ variant, size, className })),
			},
			props,
		),
		render,
		state: {
			slot: 'item',
			variant,
			size,
		},
	})
}

const itemMediaVariants = cva(
	'flex shrink-0 items-center justify-center gap-2 group-has-data-[slot=item-description]/item:translate-y-0.5 group-has-data-[slot=item-description]/item:self-start [&_svg]:pointer-events-none',
	{
		variants: {
			variant: {
				default: 'bg-transparent',
				icon: "[&_svg:not([class*='size-'])]:size-4",
				image:
					'size-10 overflow-hidden rounded-sm group-data-[size=sm]/item:size-8 group-data-[size=xs]/item:size-6 [&_img]:size-full [&_img]:object-cover',
			},
		},
		defaultVariants: {
			variant: 'default',
		},
	},
)

function ItemMedia({
	className,
	variant = 'default',
	...props
}: React.ComponentProps<'div'> & VariantProps<typeof itemMediaVariants>) {
	return (
		<div
			data-slot="item-media"
			data-variant={variant}
			className={cn(itemMediaVariants({ variant, className }))}
			{...props}
		/>
	)
}

function ItemContent({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot="item-content"
			className={cn(
				'flex flex-1 flex-col gap-1 group-data-[size=xs]/item:gap-0 [&+[data-slot=item-content]]:flex-none',
				className,
			)}
			{...props}
		/>
	)
}

function ItemTitle({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot="item-title"
			className={cn(
				'line-clamp-1 flex w-fit items-center gap-2 text-sm leading-snug font-medium underline-offset-4',
				className,
			)}
			{...props}
		/>
	)
}

function ItemDescription({ className, ...props }: React.ComponentProps<'p'>) {
	return (
		<p
			data-slot="item-description"
			className={cn(
				'line-clamp-2 text-left text-sm leading-normal font-normal text-muted-foreground group-data-[size=xs]/item:text-xs [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary',
				className,
			)}
			{...props}
		/>
	)
}

// A trailing action beside an Item's content (Figma "Item / Actions"), such
// as the "Hier beginnen" and "Weiter" CTAs on a Kapitel page (issue #100). No
// caller before this one needed it: ItemContent's own `flex-1` already pushes
// this slot to the row's end.
function ItemActions({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div data-slot="item-actions" className={cn('flex items-center gap-2', className)} {...props} />
	)
}

// An Item's trailing CTA that only restates its own, single destination (the
// whole Item is already the Link): a visual affordance, not a second
// interactive target, so it's a plain `<span>` with `aria-hidden`, not
// another Button or Link (issue #100's own "Hier beginnen"/"Weiter" CTAs).
// A Rundgang Station's "Hier einsteigen" (issue #118) passes its reading
// time as `lead`, rendered before the span inside the same ItemActions.
// `ghost` (issue #181, Bibliothek / Eintrag's "Lesen") is the quiet case:
// nothing moves the visitor forward or elsewhere here, the Item's own border
// already carries the affordance.
function decorativeCta(
	variant: 'default' | 'outline' | 'ghost',
	label: string,
	lead?: React.ReactNode,
) {
	return (
		<ItemActions>
			{lead}
			<span aria-hidden="true" className={buttonVariants({ variant, size: 'sm' })}>
				{label}
			</span>
		</ItemActions>
	)
}

interface NachbarItemProps extends VariantProps<typeof itemVariants> {
	// Always a <Link>, e.g. `render={<Link href={nachbar.url} />}` — the
	// whole Item is its one destination, the same `render` prop Item itself
	// takes.
	render: React.ReactElement
	// The Illustration beside the title (an `ItemMedia`), unset on the
	// Abschnitt page's own previous/next Item (Figma draws no Media there).
	media?: React.ReactNode
	title: React.ReactNode
	description?: React.ReactNode
	// A trailing `decorativeCta(...)`, unset everywhere but the Kapitel
	// page's "Weiter" link to its next Kapitel.
	cta?: React.ReactNode
	className?: string
}

// A previous/next neighbour Item (issue #247): the one shape behind the
// Viertel and Zentrum pages' "Weiter im Stadtplan" Items, the Abschnitt
// page's previous/next Abschnitt Items (no Media) and the Kapitel page's
// link to its next Kapitel (a trailing `cta`) — the three differ only in
// `media`, `size`, `className` and `cta`, not in shape, so one component
// takes them as props instead of three near-identical Items per page.
function NachbarItem({
	render,
	media,
	title,
	description,
	cta,
	variant = 'outline',
	size = 'default',
	className,
}: NachbarItemProps) {
	return (
		<Item render={render} variant={variant} size={size} className={className}>
			{media}
			<ItemContent>
				<ItemTitle>{title}</ItemTitle>
				{description && <ItemDescription>{description}</ItemDescription>}
			</ItemContent>
			{cta}
		</Item>
	)
}

export {
	decorativeCta,
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemMedia,
	ItemTitle,
	NachbarItem,
}
