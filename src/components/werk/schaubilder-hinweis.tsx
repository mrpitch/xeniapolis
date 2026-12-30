import { cn } from 'cn'
import type * as React from 'react'

import { Tagline } from '@/components/pro-blocks/landing-page/tagline'
import { WerkLink } from '@/components/werk/werk-link'
import { pluralForm, t } from '@/lib/dictionary'

interface SchaubilderHinweisProps extends React.ComponentProps<'section'> {
	url: string
	count: number
}

// The way from the page of a Werk to the overview of its Schaubilder (issue #373).
function SchaubilderHinweis({ url, count, className, ...props }: SchaubilderHinweisProps) {
	return (
		<section
			data-slot="schaubilder-hinweis"
			className={cn('flex flex-col gap-3 text-sm', className)}
			{...props}
		>
			{/* eslint-disable-next-line jsx-a11y/heading-has-content */}
			<Tagline render={<h2 />}>{t('werk.schaubilder')}</Tagline>
			<WerkLink href={url}>
				{t(`werk.schaubilder.ansehen.${pluralForm(count)}`, { n: count })}
			</WerkLink>
		</section>
	)
}

export { SchaubilderHinweis }
