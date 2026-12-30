import { cn } from 'cn'
import Link from 'next/link'
import type * as React from 'react'

import { Zeichnung } from '@/components/schaubild/zeichnung'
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
	const { id, title, description, scene, stelle } = schaubild
	return (
		<div
			data-slot="schaubild-detail"
			className={cn('flex min-h-0 flex-1 flex-col', className)}
			{...props}
		>
			<div className="flex flex-col items-start gap-1 px-5 py-3 md:px-6">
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
			<div data-slot="buehne" className="relative min-h-48 flex-1">
				<Zeichnung
					scene={scene}
					imageBase={contentAssetUrl(id)}
					label={description}
					data-pagefind-ignore=""
					className="absolute inset-0"
				/>
			</div>
		</div>
	)
}

export { SchaubildDetail }
