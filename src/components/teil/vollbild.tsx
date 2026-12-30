'use client'

import { cn } from 'cn'
import * as React from 'react'

import { ABBILDUNG_BUTTON_CLASS } from '@/components/teil/abbildung-button-class'
import { Button } from '@/components/ui/button'
import {
	Dialog,
	DialogClose,
	DialogPopup,
	DialogPortal,
	DialogTitle,
	DialogTrigger,
} from '@/components/ui/dialog'
import { Icon } from '@/components/ui/icons'
import { t } from '@/lib/dictionary'
import { usePictureZoom } from '@/lib/picture-zoom'

interface VollbildProps extends React.ComponentProps<typeof DialogTrigger> {
	unterschrift?: string
	// The one picture, as the body renders it.
	children: React.ReactNode
}

// A zoom button at the end of its range keeps the focus, so the keys still work.
const zoomButton = 'size-11 data-disabled:cursor-default data-disabled:opacity-50 lg:size-9'

// The open screen, mounted each time it opens, so it always starts with the whole picture.
function VollbildFlaeche({
	unterschrift,
	children,
}: Pick<VollbildProps, 'unterschrift' | 'children'>) {
	const zoomInRef = React.useRef<HTMLButtonElement>(null)
	const pictureId = React.useId()
	const { areaRef, areaProps, handleKeyDown, zoom, scale, isFitted, isLargest, pictureStyle } =
		usePictureZoom()

	function handleZoomIn() {
		zoom('in')
	}

	function handleZoomOut() {
		zoom('out')
	}

	return (
		<DialogPopup
			data-slot="vollbild"
			aria-describedby={pictureId}
			initialFocus={zoomInRef}
			onKeyDown={handleKeyDown}
			className="inset-0 flex flex-col overflow-y-auto bg-background text-sm text-foreground outline-none"
		>
			<div className="flex shrink-0 items-center justify-between gap-2 border-b px-5 py-3 lg:px-6">
				<div className="flex items-center gap-2">
					<Button
						variant="outline"
						size="icon-lg"
						className={zoomButton}
						focusableWhenDisabled
						disabled={isFitted}
						aria-label={t('teil.vollbild.verkleinern')}
						onClick={handleZoomOut}
					>
						<Icon iconName="minusSign" className="size-5" />
					</Button>
					<output data-slot="zoomstufe" className="font-medium">
						{isFitted || scale === undefined
							? t('teil.vollbild.eingepasst')
							: t('teil.vollbild.zoomstufe', { prozent: Math.round(scale * 100) })}
					</output>
					<Button
						ref={zoomInRef}
						variant="outline"
						size="icon-lg"
						className={zoomButton}
						focusableWhenDisabled
						disabled={isLargest}
						aria-label={t('teil.vollbild.vergroessern')}
						onClick={handleZoomIn}
					>
						<Icon iconName="plusSign" className="size-5" />
					</Button>
				</div>
				<DialogClose
					render={<Button variant="outline" size="icon-lg" className="size-11 lg:size-9" />}
					aria-label={t('teil.vollbild.schliessen')}
				>
					<Icon iconName="x" className="size-5" />
				</DialogClose>
			</div>
			{/* In a window too low for it, the screen scrolls instead of losing the picture. */}
			<div
				ref={areaRef}
				data-slot="vollbild-bildflaeche"
				className={cn(
					'relative min-h-48 flex-1 touch-none overflow-hidden px-5 py-6 select-none lg:px-6',
					!isFitted && 'cursor-grab active:cursor-grabbing',
				)}
				{...areaProps}
			>
				<div
					id={pictureId}
					style={pictureStyle}
					className={cn(
						'pointer-events-none absolute top-1/2 left-1/2 bg-card ring-1 ring-border [&_img]:size-full [&_img]:max-w-none [&_p]:contents',
						!pictureStyle && 'invisible',
					)}
				>
					{children}
				</div>
			</div>
			{unterschrift ? (
				<div className="shrink-0 border-t px-5 py-4 lg:px-6">
					<DialogTitle render={<p />} className="mx-auto max-w-152 leading-relaxed lg:text-center">
						{unterschrift}
					</DialogTitle>
				</div>
			) : (
				<DialogTitle className="sr-only">{t('teil.vollbild.ohneUnterschrift')}</DialogTitle>
			)}
		</DialogPopup>
	)
}

// Xenia / Werk / Vollbild (Figma 37123:12787) with the button that opens it: a picture
// of the manuscript at full screen, to zoom and move by buttons, keys, pinch and drag. Without
// JavaScript there is no button; the picture stands in the text.
function Vollbild({ unterschrift, className, children, ...props }: VollbildProps) {
	return (
		<Dialog>
			<DialogTrigger
				data-slot="vollbild-oeffnen"
				data-pagefind-ignore
				aria-label={
					unterschrift ? t('teil.vollbild.abbildungVergroessern', { unterschrift }) : undefined
				}
				render={<Button variant="outline" size="sm" />}
				className={cn(ABBILDUNG_BUTTON_CLASS, 'noscript:hidden', className)}
				{...props}
			>
				<Icon iconName="arrowExpand" data-icon="inline-start" />
				{t('teil.vollbild.vergroessern')}
			</DialogTrigger>
			<DialogPortal>
				<VollbildFlaeche unterschrift={unterschrift}>{children}</VollbildFlaeche>
			</DialogPortal>
		</Dialog>
	)
}

export { Vollbild }
