import { cn } from 'cn'
import * as React from 'react'

import { ReadingPlaceLink } from '@/components/navigation/reading-place-link'
import { teilKurztitel } from '@/components/teil/teil-kurztitel'
import { Item, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item'
import type { Teil } from '@/lib/content'
import { t } from '@/lib/dictionary'

interface WeiterlesenProps extends React.ComponentProps<'nav'> {
	teile: readonly Teil[]
}

// The previous and the next Teil at the end of the text (Figma Leseseite
// 37129:10125), with their titles in full.
function Weiterlesen({ teile, className, ...props }: WeiterlesenProps) {
	const labelId = React.useId()

	return (
		<nav
			data-slot="weiterlesen"
			data-pagefind-ignore=""
			aria-labelledby={labelId}
			className={cn('flex flex-col gap-3', className)}
			{...props}
		>
			<h2 id={labelId} className="text-sm font-medium text-muted-foreground">
				{t('teil.weiterlesen')}
			</h2>
			<ul className="grid gap-3 sm:grid-cols-2">
				{teile.map((teil) => {
					const kurztitel = teilKurztitel(teil)
					return (
						<li key={teil.id} className="flex">
							<Item
								render={<ReadingPlaceLink href={teil.url} />}
								variant="outline"
								className="items-start bg-card"
							>
								<ItemContent>
									<ItemTitle className="line-clamp-none leading-4">{kurztitel}</ItemTitle>
									{kurztitel !== teil.title && (
										<ItemDescription className="line-clamp-none">{teil.title}</ItemDescription>
									)}
								</ItemContent>
							</Item>
						</li>
					)
				})}
			</ul>
		</nav>
	)
}

export { Weiterlesen }
