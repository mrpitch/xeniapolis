import { cn } from 'cn'
import Link from 'next/link'
import type * as React from 'react'

import { buttonVariants } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'

// The text link with an arrow between a Werk and the Werkgeschichte (Figma
// 37140:24409, 37181:62824), 44px tall below md.
function WerkLink({ className, children, ...props }: React.ComponentProps<typeof Link>) {
	return (
		<Link
			data-slot="werk-link"
			className={cn(
				buttonVariants({ variant: 'link', size: 'sm' }),
				'h-11 self-start border-x-0 px-0 text-sm has-data-[icon=inline-end]:pr-0 md:h-7',
				className,
			)}
			{...props}
		>
			{children}
			<Icon iconName="arrowRight" data-icon="inline-end" />
		</Link>
	)
}

export { WerkLink }
