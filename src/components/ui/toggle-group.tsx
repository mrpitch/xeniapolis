import { Toggle as TogglePrimitive } from '@base-ui/react/toggle'
import { ToggleGroup as ToggleGroupPrimitive } from '@base-ui/react/toggle-group'
import { cn } from 'cn'

function ToggleGroup<Value extends string>({
	className,
	...props
}: ToggleGroupPrimitive.Props<Value>) {
	return (
		<ToggleGroupPrimitive
			data-slot="toggle-group"
			className={cn('flex w-fit items-center rounded-lg border bg-background', className)}
			{...props}
		/>
	)
}

function ToggleGroupItem<Value extends string>({
	className,
	...props
}: TogglePrimitive.Props<Value>) {
	return (
		<TogglePrimitive
			data-slot="toggle-group-item"
			className={cn(
				'inline-flex h-full cursor-pointer items-center justify-center rounded-lg px-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground outline-none select-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-muted aria-pressed:text-foreground motion-safe:transition-all',
				className,
			)}
			{...props}
		/>
	)
}

export { ToggleGroup, ToggleGroupItem }
