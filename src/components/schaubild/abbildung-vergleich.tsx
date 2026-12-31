'use client'

import { cn } from 'cn'
import * as React from 'react'

import { BildFlaeche } from '@/components/ui/bild-flaeche'
import { Button } from '@/components/ui/button'
import { ZoomLeiste } from '@/components/ui/zoom-leiste'
import { t } from '@/lib/dictionary'
import { usePictureZoom } from '@/lib/picture-zoom'

interface AbbildungVergleichProps extends React.ComponentProps<'aside'> {
	src: string
	alt: string
}

// Mounted each time it opens, so it always starts with the whole picture.
function Bild({ src, alt }: Pick<AbbildungVergleichProps, 'src' | 'alt'>) {
	const pictureZoom = usePictureZoom()
	return (
		<>
			<ZoomLeiste pictureZoom={pictureZoom} hasFit onKeyDown={pictureZoom.handleKeyDown} />
			<BildFlaeche pictureZoom={pictureZoom} className="min-h-48 w-full flex-1">
				{/* eslint-disable-next-line @next/next/no-img-element -- its size is unknown, and only the dev build shows it */}
				<img src={src} alt={alt} />
			</BildFlaeche>
		</>
	)
}

// The image of the Abbildung next to the stage of its Draft Schaubild, for the owner, who
// compares the two before the release (ADR-0009, issue #361). Only the dev build has it.
function AbbildungVergleich({ src, alt, className, ...props }: AbbildungVergleichProps) {
	const [isOpen, setIsOpen] = React.useState(false)

	function handleToggle() {
		setIsOpen((current) => !current)
	}

	return (
		<aside
			data-slot="abbildung-vergleich"
			data-pagefind-ignore=""
			aria-label={t('schaubild.vergleich.bild')}
			className={cn(
				'flex min-w-0 flex-col items-start gap-3 border-t px-5 py-3 text-sm lg:border-t-0 lg:border-l',
				isOpen && 'flex-1',
				className,
			)}
			{...props}
		>
			<Button variant="outline" size="lg" aria-expanded={isOpen} onClick={handleToggle}>
				{isOpen ? t('schaubild.vergleich.ausblenden') : t('schaubild.vergleich.zeigen')}
			</Button>
			{isOpen && <Bild src={src} alt={alt} />}
		</aside>
	)
}

export { AbbildungVergleich }
