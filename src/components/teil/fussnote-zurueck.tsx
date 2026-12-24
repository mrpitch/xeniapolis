import { cn } from 'cn'
import type * as React from 'react'

import { fussnoteZifferId } from '@/components/teil/fussnote-ids'
import { FussnotenLink } from '@/components/teil/fussnoten-link'
import { buttonVariants } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import { t } from '@/lib/dictionary'

interface FussnoteZurueckProps extends Omit<
	React.ComponentProps<typeof FussnotenLink>,
	'zielId' | 'children'
> {
	nummer: number
}

// Leads from a footnote in the list back to its number in the text.
function FussnoteZurueck({ nummer, className, ...props }: FussnoteZurueckProps) {
	return (
		<FussnotenLink
			data-slot="fussnote-zurueck"
			data-pagefind-ignore
			zielId={fussnoteZifferId(nummer)}
			aria-label={t('teil.fussnote.zurueckVon', { nummer })}
			className={cn(
				buttonVariants({ variant: 'link', size: 'sm' }),
				'px-0 text-sm has-data-[icon=inline-start]:pl-0',
				className,
			)}
			{...props}
		>
			<Icon iconName="arrowUp" data-icon="inline-start" />
			{t('teil.fussnote.zurueck')}
		</FussnotenLink>
	)
}

export { FussnoteZurueck }
