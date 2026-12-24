import { Separator as SeparatorPrimitive } from '@base-ui/react/separator'
import { cn } from 'cn'
import type * as React from 'react'

type SeparatorProps = Omit<React.ComponentProps<'div'>, 'role'> &
	Pick<SeparatorPrimitive.Props, 'orientation'> & {
		// Only a line, which says nothing to a screen reader.
		role?: 'presentation'
	}

// The primitive always writes an `aria-orientation`, which ARIA doesn't allow on a mere
// line, and an `undefined` for it gets lost between server and client. So that one is a div.
function Separator({ className, orientation = 'horizontal', role, ...props }: SeparatorProps) {
	const classes = cn(
		'shrink-0 bg-border data-horizontal:h-px data-horizontal:w-full data-vertical:w-px data-vertical:self-stretch',
		className,
	)
	if (role === 'presentation') {
		return (
			<div
				data-slot="separator"
				role={role}
				data-orientation={orientation}
				className={classes}
				{...props}
			/>
		)
	}
	return (
		<SeparatorPrimitive
			data-slot="separator"
			orientation={orientation}
			className={classes}
			{...props}
		/>
	)
}

export { Separator }
