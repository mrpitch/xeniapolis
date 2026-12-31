'use client'

import { cn } from 'cn'
import * as React from 'react'

import { SchaubildLink } from '@/components/schaubild/schaubild-link'
import { Zeichnung } from '@/components/schaubild/zeichnung'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import type { Scene, SchaubildLage } from '@/lib/content'
import { pluralForm, t } from '@/lib/dictionary'

interface LeistenEintrag {
	nummer: number
	lage: SchaubildLage
	url: string
	title: string
	// How many labels it shares with the one in view (issue #367).
	verweiseCount: number
	imageBase: string
	// Its scene without what a picture of the strip can't show (still-scene.ts).
	still: Scene
}

interface GruppenLeisteProps extends React.ComponentProps<'nav'> {
	eintraege: readonly LeistenEintrag[]
}

const LAGE_LABEL = {
	aktuell: t('schaubild.lage.aktuell'),
	liegtDarin: t('schaubild.lage.liegtDarin'),
	enthaelt: t('schaubild.lage.enthaelt'),
	daneben: t('schaubild.lage.daneben'),
} as const satisfies Record<SchaubildLage, string>

function verweiseLabel(count: number): string {
	if (count === 0) return t('schaubild.verweiseCount.none')
	return t(
		pluralForm(count) === 'one' ? 'schaubild.verweiseCount.one' : 'schaubild.verweiseCount.other',
		{ n: count },
	)
}

// The line of a group above the stage (issue #366): every Schaubild with its number, its title, how
// it relates to the one in view and how many labels both have. "Bilder" unfolds it into a strip with a small picture of
// each. The tab of the one the reader came from leads back to the Blickpunkt they left there (issue
// #370). Without JavaScript the line stands there folded, and its links work.
function GruppenLeiste({ eintraege, className, ...props }: GruppenLeisteProps) {
	const [hasBilder, setHasBilder] = React.useState(false)
	const listRef = React.useRef<HTMLUListElement>(null)
	const listId = React.useId()

	// In a narrow window the tab of the current one can stand outside the line.
	React.useEffect(() => {
		const list = listRef.current
		const current = list?.querySelector('[aria-current]')
		if (!list || !current) return
		const tab = current.getBoundingClientRect()
		const line = list.getBoundingClientRect()
		list.scrollLeft += tab.left + tab.width / 2 - (line.left + line.width / 2)
	}, [])

	function handleToggle() {
		setHasBilder((current) => !current)
	}

	return (
		<nav
			data-slot="gruppen-leiste"
			data-pagefind-ignore=""
			aria-label={t('schaubild.gruppe')}
			className={cn('flex items-start gap-3 border-b bg-card px-5 py-2 md:px-6', className)}
			{...props}
		>
			<ul ref={listRef} id={listId} className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
				{eintraege.map(({ nummer, lage, url, title, verweiseCount, imageBase, still }) => (
					<li key={url} className="max-w-60 min-w-44 flex-1">
						<SchaubildLink
							href={url}
							isReturn
							title={title}
							aria-current={lage === 'aktuell' ? 'page' : undefined}
							className="flex h-full min-h-11 flex-col gap-1 border bg-background px-2 py-1.5 text-sm text-foreground outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
						>
							{hasBilder && (
								<span className="relative block aspect-video bg-background">
									<Zeichnung scene={still} imageBase={imageBase} className="absolute inset-0" />
								</span>
							)}
							<span className="flex items-baseline gap-2">
								<span className="font-mono text-xs">{nummer}</span>
								<span className={cn('font-medium', !hasBilder && 'line-clamp-2')}>{title}</span>
							</span>
							<span className="text-xs">
								{lage === 'aktuell'
									? LAGE_LABEL[lage]
									: t('schaubild.lage.mitVerweisen', {
											lage: LAGE_LABEL[lage],
											verweise: verweiseLabel(verweiseCount),
										})}
							</span>
						</SchaubildLink>
					</li>
				))}
			</ul>
			<Button
				variant="outline"
				size="lg"
				className="group/bilder h-11 lg:h-9 noscript:hidden"
				aria-expanded={hasBilder}
				aria-controls={listId}
				onClick={handleToggle}
			>
				{t('schaubild.gruppe.bilder')}
				<Icon
					iconName="chevronDown"
					data-icon="inline-end"
					className="group-aria-expanded/bilder:rotate-180"
				/>
			</Button>
		</nav>
	)
}

export { GruppenLeiste, type LeistenEintrag }
