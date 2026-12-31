import { cn } from 'cn'
import type * as React from 'react'

import { Button } from '@/components/ui/button'
import { t } from '@/lib/dictionary'
import type { GenannteBeschriftung } from '@/lib/schaubild'

interface FundstellenProps extends React.ComponentProps<'div'> {
	beschriftung: GenannteBeschriftung
	// The titles of all Blickpunkte.
	titles: readonly string[]
	// The Blickpunkt in view, from 1.
	current: number | undefined
	onBlickpunktSelect: (nummer: number) => void
	onRelease: () => void
}

interface FundstelleProps {
	nummer: number
	titel: string
	isCurrent: boolean
	onSelect: (nummer: number) => void
}

function Fundstelle({ nummer, titel, isCurrent, onSelect }: FundstelleProps) {
	function handleClick() {
		onSelect(nummer)
	}

	return (
		<Button
			// The line of buttons scrolls, so it would cut off a ring around one.
			// Not `outline`: in the dark Darstellung its own border wins over that of the current one.
			variant="ghost"
			size="sm"
			aria-current={isCurrent ? 'step' : undefined}
			onClick={handleClick}
			className="h-auto min-h-11 max-w-full border-border bg-background py-1 text-left whitespace-normal focus-visible:ring-inset aria-[current=step]:border-primary lg:min-h-7"
		>
			{t('schaubild.lesegang.blickpunktTitel', { n: nummer, titel })}
		</Button>
	)
}

// The Blickpunkte whose text names the chosen label (issue #371), each a button that leads there.
function Fundstellen({
	beschriftung: { text, blickpunkte },
	titles,
	current,
	onBlickpunktSelect: handleSelect,
	onRelease: handleRelease,
	className,
	...props
}: FundstellenProps) {
	return (
		<div
			data-slot="fundstellen"
			className={cn('flex flex-col gap-1 lg:gap-2', className)}
			{...props}
		>
			<div className="flex items-start justify-between gap-2">
				<p className="line-clamp-2 min-w-0 pt-1">
					{t('schaubild.beschriftung.kommtVor', { text })}
				</p>
				<Button variant="ghost" size="sm" className="h-11 lg:h-7" onClick={handleRelease}>
					{t('schaubild.beschriftung.loesen')}
				</Button>
			</div>
			<ul className="-mx-4 flex gap-1.5 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
				{blickpunkte.map((nummer) => (
					<li key={nummer} className="max-w-full shrink-0">
						<Fundstelle
							nummer={nummer}
							titel={titles[nummer - 1]}
							isCurrent={nummer === current}
							onSelect={handleSelect}
						/>
					</li>
				))}
			</ul>
		</div>
	)
}

export { Fundstellen, type FundstellenProps }
