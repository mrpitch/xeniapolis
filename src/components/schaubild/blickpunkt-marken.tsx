import { cn } from 'cn'
import type * as React from 'react'

import { BlickpunktNummer } from '@/components/schaubild/blickpunkt-nummer'
import type { BlickpunktPlaces } from '@/components/schaubild/place-blickpunkte'
import { t } from '@/lib/dictionary'

interface BlickpunktMarkenProps extends React.ComponentProps<'div'> {
	// The current Blickpunkt, from 1.
	nummer: number
	places: BlickpunktPlaces
	nextTitle?: string
	onNext: () => void
}

// The frame around what the current Blickpunkt speaks of, with the number the card has too, and
// the mark of the next one, a button that leads there (issue #369). They lie over the drawing
// and keep their size at every zoom. The frame is hidden from a screen reader, which has the card.
function BlickpunktMarken({
	nummer,
	places: { frame, current, next },
	nextTitle,
	onNext: handleNext,
	className,
	...props
}: BlickpunktMarkenProps) {
	return (
		<div
			data-slot="blickpunkt-marken"
			data-pagefind-ignore=""
			className={cn('pointer-events-none absolute inset-0 overflow-clip', className)}
			{...props}
		>
			<div
				data-slot="blickpunkt-rahmen"
				aria-hidden="true"
				className="absolute border-2 border-primary ring-2 ring-background"
				style={{ left: frame.x, top: frame.y, width: frame.width, height: frame.height }}
			/>
			{current.map(({ x, y }, index) => (
				<BlickpunktNummer
					// eslint-disable-next-line restrictions/array-index-key -- the frame's first, then the mark's
					key={index}
					aria-hidden="true"
					className="absolute ring-2 ring-background"
					style={{ left: x, top: y }}
				>
					{nummer}
				</BlickpunktNummer>
			))}
			{next && nextTitle !== undefined && (
				<button
					type="button"
					data-slot="blickpunkt-naechster"
					aria-label={t('schaubild.lesegang.blickpunktTitel', { n: nummer + 1, titel: nextTitle })}
					title={nextTitle}
					onClick={handleNext}
					className="group/naechster pointer-events-auto absolute cursor-pointer rounded-xs ring-2 ring-background outline-none focus-visible:z-10 focus-visible:ring-4 focus-visible:ring-ring"
					style={{ left: next.x, top: next.y }}
				>
					<BlickpunktNummer className="border-2 border-primary bg-card text-primary group-hover/naechster:bg-secondary group-hover/naechster:text-secondary-foreground">
						{nummer + 1}
					</BlickpunktNummer>
				</button>
			)}
		</div>
	)
}

export { BlickpunktMarken }
