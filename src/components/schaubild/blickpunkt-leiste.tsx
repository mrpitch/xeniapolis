import { cn } from 'cn'
import type * as React from 'react'

import { Button } from '@/components/ui/button'
import { t } from '@/lib/dictionary'
import { useCurrentInLine } from '@/lib/hooks/use-current-in-line'

interface BlickpunktLeisteProps extends React.ComponentProps<'ol'> {
	titles: readonly string[]
	// The Blickpunkt in view, from 1; undefined for the introduction.
	current: number | undefined
	visited: ReadonlySet<number>
	onBlickpunktChange: (nummer: number | undefined) => void
}

const BUTTON_CLASS =
	'border-border text-xs aria-[current=step]:border-primary aria-[current=step]:bg-primary aria-[current=step]:text-primary-foreground lg:h-7'

// The strip of a Lesegang (issue #368): the introduction and every Blickpunkt as a button
// that leads there. The current one is Petrol, a visited one Petrolschleier. Below `lg` it is one
// line that scrolls sideways to the current one: a second line would come out of the text.
function BlickpunktLeiste({
	titles,
	current,
	visited,
	onBlickpunktChange: handleChange,
	className,
	...props
}: BlickpunktLeisteProps) {
	const listRef = useCurrentInLine<HTMLOListElement>(current)

	function handleStart() {
		handleChange(undefined)
	}

	return (
		<ol
			ref={listRef}
			data-slot="blickpunkt-leiste"
			aria-label={t('schaubild.lesegang.blickpunkte')}
			className={cn(
				// The padding leaves room for the focus rings.
				'-mx-4 -my-1 flex gap-1 overflow-x-auto px-4 py-1 lg:m-0 lg:flex-wrap lg:overflow-visible lg:p-0',
				className,
			)}
			{...props}
		>
			<li className="shrink-0">
				<Button
					variant="ghost"
					className={BUTTON_CLASS}
					aria-current={current === undefined ? 'step' : undefined}
					onClick={handleStart}
				>
					{t('schaubild.lesegang.einleitung.kurz')}
				</Button>
			</li>
			{titles.map((titel, index) => {
				const nummer = index + 1
				const isVisited = visited.has(nummer)
				function handleClick() {
					handleChange(nummer)
				}
				return (
					<li key={nummer} className="shrink-0">
						<Button
							variant="ghost"
							size="icon"
							title={titel}
							aria-label={t(
								isVisited
									? 'schaubild.lesegang.blickpunktBesucht'
									: 'schaubild.lesegang.blickpunktTitel',
								{ n: nummer, titel },
							)}
							aria-current={nummer === current ? 'step' : undefined}
							data-visited={isVisited || undefined}
							className={cn(
								BUTTON_CLASS,
								'font-mono not-aria-[current=step]:data-visited:bg-secondary not-aria-[current=step]:data-visited:text-secondary-foreground lg:w-7',
							)}
							onClick={handleClick}
						>
							{nummer}
						</Button>
					</li>
				)
			})}
		</ol>
	)
}

export { BlickpunktLeiste }
