'use client'

import { cn } from 'cn'
import * as React from 'react'

import { t } from '@/lib/dictionary'

interface MatrixRahmenProps {
	// Names the table's area for a screen reader.
	label: string
	children: React.ReactNode
}

// The frame of a Matrix. When the table is wider, it scrolls in here, so the page
// never does, and the frame shows it: the cut edge fades out and a line below
// says so. The slider stands in for the scrollbar, which many systems hide; without
// JavaScript the scrollbar stays. It is for the pointer only: with the keyboard, the area itself
// takes the focus, until the script has found that the table fits. So it also does
// without JavaScript.
function MatrixRahmen({ label, children }: MatrixRahmenProps) {
	const areaRef = React.useRef<HTMLDivElement>(null)
	const [scroll, setScroll] = React.useState<{ position: number; end: number }>()
	const { position, end } = scroll ?? { position: 0, end: 0 }
	const isTooWide = end > 0
	const mayScroll = !scroll || isTooWide

	function handleMeasure() {
		const area = areaRef.current
		if (!area) return
		setScroll({
			position: Math.round(area.scrollLeft),
			end: area.scrollWidth - area.clientWidth,
		})
	}

	function handleSlide(event: React.ChangeEvent<HTMLInputElement>) {
		if (!areaRef.current) return
		areaRef.current.scrollLeft = event.target.valueAsNumber
		handleMeasure()
	}

	React.useEffect(() => {
		const area = areaRef.current
		if (!area) return
		const observer = new ResizeObserver(handleMeasure)
		observer.observe(area)
		for (const content of area.children) observer.observe(content)
		return () => observer.disconnect()
	}, [])

	return (
		<>
			<div className="overflow-hidden rounded-lg border has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
				<div
					ref={areaRef}
					data-slot="matrix-rahmen"
					onScroll={handleMeasure}
					className={cn(
						'overflow-x-auto outline-none',
						isTooWide && 'no-scrollbar',
						position > 0 && 'mask-l-from-[calc(100%-48px)]',
						position < end - 1 && 'mask-r-from-[calc(100%-48px)]',
					)}
					role="region"
					aria-label={label}
					{...(mayScroll && { tabIndex: 0 })}
				>
					{children}
				</div>
			</div>
			{isTooWide && (
				<div data-slot="matrix-verschieben" className="flex items-center gap-3">
					<span className="shrink-0 text-muted-foreground">{t('teil.matrix.verschieben')}</span>
					<input
						type="range"
						aria-hidden
						tabIndex={-1}
						min={0}
						max={end}
						value={position}
						onChange={handleSlide}
						className="h-5 min-w-0 flex-1 cursor-pointer appearance-none bg-transparent [&::-moz-range-thumb]:h-1 [&::-moz-range-thumb]:w-16 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-muted-foreground [&::-moz-range-track]:h-1 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-border [&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-border [&::-webkit-slider-thumb]:h-1 [&::-webkit-slider-thumb]:w-16 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-muted-foreground"
					/>
				</div>
			)}
		</>
	)
}

export { MatrixRahmen }
