'use client'

import { cn } from 'cn'
import type * as React from 'react'

import { type HerkunftZiel, originIn, wholeAddress } from '@/components/schaubild/herkunft'
import { SchaubildLink } from '@/components/schaubild/schaubild-link'
import { t } from '@/lib/dictionary'
import { useAddress } from '@/lib/hooks/use-address'

interface HerkunftLinkProps extends Omit<React.ComponentProps<typeof SchaubildLink>, 'href'> {
	// The Schaubilder of the Werk with a Lesegang, without those a tab leads back to.
	ziele: readonly HerkunftZiel[]
}

// The way back to the Blickpunkt the reader left on a Schaubild that has no tab here (issue #356,
// story 40): a Verweis reaches the whole Werk, the line of a group only its own. Not there for a
// reader who came another way, nor in the exported page.
function HerkunftLink({ ziele, className, ...props }: HerkunftLinkProps) {
	const origin = originIn(ziele, useAddress(wholeAddress, ''))
	if (!origin) return null
	return (
		<SchaubildLink
			href={origin.url}
			isReturn
			className={cn('line-clamp-1 lg:line-clamp-none', className)}
			{...props}
		>
			{t('schaubild.zumBlickpunkt', { n: origin.nummer, titel: origin.title })}
		</SchaubildLink>
	)
}

export { HerkunftLink }
