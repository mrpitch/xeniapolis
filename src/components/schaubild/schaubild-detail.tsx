import { cn } from 'cn'
import Link from 'next/link'
import type * as React from 'react'

import { AbbildungVergleich } from '@/components/schaubild/abbildung-vergleich'
import { SchaubildBuehne } from '@/components/schaubild/schaubild-buehne'
import type { Schaubild } from '@/lib/content'
import { contentAssetUrl } from '@/lib/content'
import { t } from '@/lib/dictionary'

interface SchaubildDetailProps extends React.ComponentProps<'div'> {
	schaubild: Schaubild
}

// The page of a Schaubild (issue #359): the way back to its place in the Werk, its title,
// and the drawing on a stage that takes the rest of the window (SiteShell, `buehne`). In a
// window too low for it the page scrolls instead of losing the picture.
function SchaubildDetail({ schaubild, className, ...props }: SchaubildDetailProps) {
	const { id, title, description, draft, abbildung, scene, stelle } = schaubild
	// For the check before the release (ADR-0009): a release has neither the Draft nor this view.
	const hasVergleich = process.env.NODE_ENV === 'development' && draft
	return (
		<div
			data-slot="schaubild-detail"
			className={cn('flex min-h-0 flex-1 flex-col', className)}
			{...props}
		>
			<SchaubildBuehne
				scene={scene}
				imageBase={contentAssetUrl(id)}
				label={description}
				beside={
					hasVergleich &&
					abbildung && <AbbildungVergleich src={abbildung.bildUrl} alt={description} />
				}
			>
				<div className="flex flex-col items-start gap-1">
					<Link
						href={stelle.url}
						data-pagefind-ignore=""
						className="text-sm text-primary underline underline-offset-4"
					>
						{stelle.title === undefined
							? t('schaubild.zumTeil')
							: t('schaubild.zumAbschnitt', { titel: stelle.title })}
					</Link>
					<h1 className="font-heading text-2xl text-foreground">{title}</h1>
				</div>
			</SchaubildBuehne>
		</div>
	)
}

export { SchaubildDetail }
