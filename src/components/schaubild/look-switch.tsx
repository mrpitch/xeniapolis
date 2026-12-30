import { cn } from 'cn'
import type * as React from 'react'

import type { Look } from '@/components/schaubild/kartei-look'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { t } from '@/lib/dictionary'

interface LookSwitchProps extends Omit<
	React.ComponentProps<typeof ToggleGroup<Look>>,
	'value' | 'onValueChange'
> {
	look: Look
	onLookChange: (look: Look) => void
}

// Changes between the two drawings of a Schaubild (ADR-0009, issue #361).
function LookSwitch({ look, onLookChange, className, ...props }: LookSwitchProps) {
	// A second press on the current one would leave none.
	function handleValueChange([next]: Look[]) {
		if (next) onLookChange(next)
	}

	return (
		<ToggleGroup
			data-slot="look-switch"
			aria-label={t('schaubild.look')}
			value={[look]}
			onValueChange={handleValueChange}
			className={cn('h-11 lg:h-9', className)}
			{...props}
		>
			<ToggleGroupItem value="kartei">{t('schaubild.look.kartei')}</ToggleGroupItem>
			<ToggleGroupItem value="original">{t('schaubild.look.original')}</ToggleGroupItem>
		</ToggleGroup>
	)
}

export { LookSwitch }
