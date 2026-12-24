'use client'

import { cn } from 'cn'
import type * as React from 'react'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'

interface GliederungSchalterProps extends React.ComponentProps<typeof Button> {
	open: boolean
	// The ID of the element it shows and hides.
	controls: string
}

// The switch under an outline: the chapters of a Teil (gliederung.tsx) or of an
// earlier Fassung (vorstufen-steckbrief.tsx). The caller words it.
// Without JavaScript it is gone, and the caller shows the outline.
function GliederungSchalter({
	open,
	controls,
	className,
	children,
	...props
}: GliederungSchalterProps) {
	return (
		<Button
			data-slot="gliederung-schalter"
			variant="ghost"
			size="sm"
			aria-expanded={open}
			aria-controls={controls}
			className={cn(
				'-ml-2.5 h-11 self-start text-sm aria-expanded:not-hover:bg-transparent md:h-7 noscript:hidden',
				className,
			)}
			{...props}
		>
			{children}
			<Icon
				iconName="chevronRight"
				data-icon="inline-end"
				className="rotate-90 group-aria-expanded/button:-rotate-90"
			/>
		</Button>
	)
}

export { GliederungSchalter }
