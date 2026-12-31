import { cn } from 'cn'
import type * as React from 'react'

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { t } from '@/lib/dictionary'

type Weg = 'lesegang' | 'frei'

interface LesegangSwitchProps extends Omit<
	React.ComponentProps<typeof ToggleGroup<Weg>>,
	'value' | 'onValueChange'
> {
	isFrei: boolean
	onFreiChange: (isFrei: boolean) => void
}

// Changes between being led through a Schaubild and exploring it freely (issue #370).
function LesegangSwitch({ isFrei, onFreiChange, className, ...props }: LesegangSwitchProps) {
	// A second press on the current one would leave none.
	function handleValueChange([next]: Weg[]) {
		if (next) onFreiChange(next === 'frei')
	}

	return (
		<ToggleGroup
			data-slot="lesegang-switch"
			aria-label={t('schaubild.weg')}
			value={[isFrei ? 'frei' : 'lesegang']}
			onValueChange={handleValueChange}
			className={cn('h-11 lg:h-9', className)}
			{...props}
		>
			<ToggleGroupItem value="lesegang">{t('schaubild.weg.lesegang')}</ToggleGroupItem>
			<ToggleGroupItem value="frei">{t('schaubild.weg.frei')}</ToggleGroupItem>
		</ToggleGroup>
	)
}

export { LesegangSwitch }
