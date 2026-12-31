import { cn } from 'cn'
import type * as React from 'react'

import { t } from '@/lib/dictionary'
import type { KarteiKind } from '@/lib/schaubild'

import { LOOKS } from './kartei-look'

interface KarteiZeichenProps extends React.ComponentProps<'svg'> {
	kind: KarteiKind
}

interface Form {
	// The outline, in a box of 32 × 20. Without it, the kind has words alone.
	path?: string
	// Lines on it that tell it from another form with the same look.
	detail?: string
	words?: string
	// For a kind whose look has no colour of its own.
	fill?: string
}

const FORMS: Record<KarteiKind, Form> = {
	bahn: { path: 'M2,7H30V13H2Z' },
	querung: { path: 'M3,14L27,2L29,6L5,18Z' },
	halt: { path: 'M4,3H28V17H4Z', words: t('schaubild.zeichen.muster.halt') },
	marke: {
		path: 'M8,10a8,8 0 1 0 16,0a8,8 0 1 0 -16,0Z',
		words: t('schaubild.zeichen.muster.marke'),
	},
	pfeil: { path: 'M4,7H18V3L28,10L18,17V13H4Z' },
	linie: { path: 'M3,16L29,4' },
	text: { words: t('schaubild.zeichen.muster.text') },
	feld: { path: 'M2,2H30V18H2Z' },
	rahmen: { path: 'M3,2H29V18H3ZM7,6V14H25V6Z' },
	begriff: { path: 'M4,4H28V16H4Z', detail: 'M9,10H23' },
	etikett: { path: 'M8,6H24V14H8Z', detail: 'M12,10H20' },
	kuerzel: { path: 'M6,3H26V17H6Z', words: t('schaubild.zeichen.muster.kuerzel') },
	zaehler: { path: 'M9,3H23V17H9Z', words: t('schaubild.zeichen.muster.zaehler') },
	akzent: { path: 'M4,3H28V17H4Z' },
	dunkel: { path: 'M4,3H28V17H4Z' },
	form: { path: 'M4,3H22L28,10L22,17H4L10,10Z' },
	folie: { path: 'M4,2H28V18H4Z', detail: 'M7,6H16M7,10H12M18,14V9H25V14Z' },
	bild: { path: 'M4,2H28V18H4Z', fill: 'fill-muted', detail: 'M4,16L12,7L18,14L22,10L28,16' },
}

// The sign of a kind for the legend (issue #362), in the look the Kartei drawing gives it and on
// the ground of the sheet. Its name stands beside it.
function KarteiZeichen({ kind, className, ...props }: KarteiZeichenProps) {
	const { path, detail, words, fill: ownFill = 'fill-none' } = FORMS[kind]
	const { fill = ownFill, line, lineWidth = 1, words: wordsClass, face } = LOOKS[kind]
	return (
		<svg
			data-slot="kartei-zeichen"
			aria-hidden="true"
			viewBox="0 0 32 20"
			className={cn('h-5 w-8 shrink-0', className)}
			{...props}
		>
			<rect width={32} height={20} className="fill-background" />
			{path && (
				<path d={path} fillRule="evenodd" strokeWidth={lineWidth} className={cn(fill, line)} />
			)}
			{detail && <path d={detail} className="fill-none stroke-muted-foreground" />}
			{words && (
				<text
					x={16}
					y={14}
					textAnchor="middle"
					fontSize={11}
					className={cn('fill-current', wordsClass, face.regular)}
				>
					{words}
				</text>
			)}
		</svg>
	)
}

export { KarteiZeichen }
