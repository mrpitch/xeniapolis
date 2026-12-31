import { cn } from 'cn'
import type * as React from 'react'

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

interface ZweiwegeSchalterProps<Value extends string> extends Omit<
	React.ComponentProps<typeof ToggleGroup<Value>>,
	'value' | 'onValueChange' | 'children'
> {
	value: Value
	onValueChange: (value: Value) => void
	options: readonly { readonly value: Value; readonly label: string }[]
}

// A switch above the stage of which one side is always on: the ways through a Schaubild and its
// drawings. Below `lg` it is as high as a finger needs, and narrow enough for two in one line
// (issue #374).
function ZweiwegeSchalter<Value extends string>({
	value,
	onValueChange,
	options,
	className,
	...props
}: ZweiwegeSchalterProps<Value>) {
	// A second press on the current one would leave none.
	function handleValueChange([next]: Value[]) {
		if (next) onValueChange(next)
	}

	return (
		<ToggleGroup
			data-slot="zweiwege-schalter"
			value={[value]}
			onValueChange={handleValueChange}
			className={cn('h-11 lg:h-9', className)}
			{...props}
		>
			{options.map((option) => (
				<ToggleGroupItem key={option.value} value={option.value} className="px-2 lg:px-2.5">
					{option.label}
				</ToggleGroupItem>
			))}
		</ToggleGroup>
	)
}

export { ZweiwegeSchalter }
