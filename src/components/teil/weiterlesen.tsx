import { cn } from 'cn'
import type * as React from 'react'

import { RailCard } from '@/components/navigation/rail-card'
import { RailHeading } from '@/components/navigation/rail-heading'
import { teilKurztitel } from '@/components/teil/teil-kurztitel'
import type { Teil } from '@/lib/content'
import { t } from '@/lib/dictionary'

interface WeiterlesenProps extends React.ComponentProps<'div'> {
	teile: readonly Teil[]
}

// The previous and the next Teil at the end of the text (Figma Leseseite 37129:8267).
function Weiterlesen({ teile, className, ...props }: WeiterlesenProps) {
	return (
		<div data-slot="weiterlesen" data-pagefind-ignore="" className={cn(className)} {...props}>
			<RailHeading>{t('teil.weiterlesen')}</RailHeading>
			<ul className="grid gap-3 sm:grid-cols-2">
				{teile.map((teil) => {
					const kurztitel = teilKurztitel(teil)
					return (
						<RailCard
							key={teil.id}
							href={teil.url}
							title={kurztitel}
							description={kurztitel === teil.title ? undefined : teil.title}
						/>
					)
				})}
			</ul>
		</div>
	)
}

export { Weiterlesen }
