import { cn } from 'cn'
import type * as React from 'react'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import { t } from '@/lib/dictionary'
import type { PictureZoom } from '@/lib/picture-zoom'
import { formatNumber } from '@/lib/utils/format-number'

interface ZoomLeisteProps extends React.ComponentProps<'div'> {
	pictureZoom: Pick<PictureZoom, 'zoom' | 'fit' | 'scale' | 'isFitted' | 'isSmallest' | 'isLargest'>
	zoomInRef?: React.Ref<HTMLButtonElement>
	// Where the steps back to the whole picture are many, a third button makes it in one.
	hasFit?: boolean
}

const BUTTON_CLASS = 'data-disabled:cursor-default data-disabled:opacity-50'
const ICON_BUTTON_CLASS = cn(BUTTON_CLASS, 'size-11 lg:size-9')

// The buttons that zoom a picture, with the readout between them (Figma 37123:12787). A
// button at the end of its range keeps the focus, so the keys still work.
function ZoomLeiste({ pictureZoom, zoomInRef, hasFit, className, ...props }: ZoomLeisteProps) {
	const { zoom, fit, scale, isFitted, isSmallest, isLargest } = pictureZoom

	function handleZoomIn() {
		zoom('in')
	}

	function handleZoomOut() {
		zoom('out')
	}

	return (
		<div data-slot="zoom-leiste" className={cn('flex items-center gap-2', className)} {...props}>
			<Button
				variant="outline"
				size="icon-lg"
				className={ICON_BUTTON_CLASS}
				focusableWhenDisabled
				disabled={isSmallest}
				aria-label={t('zoom.verkleinern')}
				onClick={handleZoomOut}
			>
				<Icon iconName="minusSign" className="size-5" />
			</Button>
			<output
				data-slot="zoomstufe"
				// Next to a third button, a longer number must not push the others away.
				className={cn('font-medium', hasFit && 'min-w-20 text-center tabular-nums')}
			>
				{isFitted || scale === undefined
					? t('zoom.eingepasst')
					: t('zoom.stufe', { prozent: formatNumber(Math.round(scale * 100)) })}
			</output>
			<Button
				ref={zoomInRef}
				variant="outline"
				size="icon-lg"
				className={ICON_BUTTON_CLASS}
				focusableWhenDisabled
				disabled={isLargest}
				aria-label={t('zoom.vergroessern')}
				onClick={handleZoomIn}
			>
				<Icon iconName="plusSign" className="size-5" />
			</Button>
			{hasFit && (
				<Button
					variant="outline"
					size="lg"
					className={cn(BUTTON_CLASS, 'h-11 lg:h-9')}
					focusableWhenDisabled
					disabled={isFitted}
					onClick={fit}
				>
					{t('zoom.einpassen')}
				</Button>
			)}
		</div>
	)
}

export { ZoomLeiste }
