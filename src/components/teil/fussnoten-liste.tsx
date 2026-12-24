import { cn } from 'cn'
import type * as React from 'react'

import { fussnoteId, fussnotenListeId } from '@/components/teil/fussnote-ids'
import { FussnoteZurueck } from '@/components/teil/fussnote-zurueck'
import type { FussnotenEintrag } from '@/components/teil/fussnoten-of'
import { t } from '@/lib/dictionary'

interface FussnotenListeProps extends React.ComponentProps<'section'> {
	fussnoten: readonly FussnotenEintrag[]
}

// The footnotes at the end of a Teil (Figma 37129:9786, entries 37121:10692), at every
// width: a popover shows one footnote, the list all of them. The entry just jumped to
// has a background.
function FussnotenListe({ fussnoten, className, ...props }: FussnotenListeProps) {
	return (
		<section
			data-slot="fussnoten-liste"
			aria-labelledby={fussnotenListeId}
			className={cn('flex flex-col gap-4', className)}
			{...props}
		>
			<h2 id={fussnotenListeId} className="font-heading text-2xl md:text-3xl">
				{t('teil.fussnote.liste')}
			</h2>
			<ol className="flex flex-col gap-1 text-sm">
				{fussnoten.map(({ nummer, text }) => (
					<li
						key={nummer}
						id={fussnoteId(nummer)}
						className="flex gap-3 rounded-lg p-3 target:bg-secondary"
					>
						<span className="w-6 shrink-0 font-medium text-muted-foreground">{nummer}</span>
						<div className="flex min-w-0 flex-col items-start gap-1">
							<p className="max-w-full leading-relaxed wrap-break-word [&_a]:text-primary [&_a]:underline">
								{text}
							</p>
							<FussnoteZurueck nummer={nummer} />
						</div>
					</li>
				))}
			</ol>
		</section>
	)
}

export { FussnotenListe }
