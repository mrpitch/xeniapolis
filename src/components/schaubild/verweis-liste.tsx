import { cn } from 'cn'
import * as React from 'react'

import { SchaubildLink } from '@/components/schaubild/schaubild-link'
import { Button } from '@/components/ui/button'
import type { SchaubildVerweis } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { verweisAnchor } from '@/lib/utils/verweis-anchor'

// Another Schaubild with the labels it shares with this one.
interface Verwandtes {
	url: string
	title: string
	verweise: readonly SchaubildVerweis[]
}

interface VerweisListeProps extends Omit<React.ComponentProps<'div'>, 'onSelect'> {
	verwandte: readonly Verwandtes[]
	// The picked label.
	selected?: SchaubildVerweis
	onSelect: (key: string) => void
}

const LINK = 'text-primary underline underline-offset-4'

interface BeschriftungProps {
	verweis: SchaubildVerweis
	isSelected: boolean
	onSelect: (key: string) => void
}

function Beschriftung({ verweis: { key, text }, isSelected, onSelect }: BeschriftungProps) {
	function handleClick() {
		onSelect(key)
	}

	return (
		<Button
			variant={isSelected ? 'default' : 'outline'}
			size="sm"
			aria-pressed={isSelected}
			onClick={handleClick}
			className="h-auto min-h-11 max-w-full py-1 text-left whitespace-normal aria-pressed:hover:bg-primary lg:min-h-7"
		>
			<span className="min-w-0 wrap-break-word hyphens-auto">{text}</span>
		</Button>
	)
}

// What its card (verweis-karte.tsx) says about the Verweise of a Schaubild (issue #367): where the picked label
// stands as well, then every related Schaubild with the labels both have. A link from the picked
// label arrives at that label, a link from the list at the whole sheet, or at the Blickpunkt the
// reader left there.
function VerweisListe({
	verwandte,
	selected,
	onSelect: handleSelect,
	className,
	...props
}: VerweisListeProps) {
	const headingId = React.useId()
	const targets = verwandte.filter(({ verweise }) =>
		verweise.some(({ key }) => key === selected?.key),
	)

	return (
		<div data-slot="verweis-liste" className={cn('flex flex-col', className)} {...props}>
			{/* It stays in sight above the list, and a screen reader hears what a pick on the stage brought. */}
			<div aria-live="polite" className="sticky top-0 border-b bg-card px-5 py-3">
				{selected ? (
					<div data-slot="verweis-ziele" className="flex flex-col gap-2">
						<p>{t('schaubild.verweise.stehtAuch', { text: selected.text })}</p>
						<ul className="flex flex-col gap-2">
							{targets.map(({ url, title }) => (
								<li key={url}>
									<SchaubildLink href={`${url}#${verweisAnchor(selected.key)}`} className={LINK}>
										{title}
									</SchaubildLink>
								</li>
							))}
						</ul>
					</div>
				) : (
					<p className="text-muted-foreground">{t('schaubild.verweise.hinweis')}</p>
				)}
			</div>
			<section aria-labelledby={headingId} className="flex flex-col gap-4 px-5 py-4">
				<h2 id={headingId} className="font-heading text-xl">
					{t('schaubild.verweise.verwandte')}
				</h2>
				<ul className="flex flex-col gap-5">
					{verwandte.map(({ url, title, verweise }) => (
						<li key={url} className="flex flex-col gap-2">
							<SchaubildLink href={url} isReturn className={LINK}>
								{title}
							</SchaubildLink>
							<ul className="flex flex-wrap gap-1.5">
								{verweise.map((verweis) => (
									<li key={verweis.key} className="max-w-full">
										<Beschriftung
											verweis={verweis}
											isSelected={verweis.key === selected?.key}
											onSelect={handleSelect}
										/>
									</li>
								))}
							</ul>
						</li>
					))}
				</ul>
			</section>
		</div>
	)
}

export { type Verwandtes, VerweisListe }
