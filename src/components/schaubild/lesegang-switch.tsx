import type * as React from 'react'

import { ZweiwegeSchalter } from '@/components/schaubild/zweiwege-schalter'
import { t } from '@/lib/dictionary'

type Weg = 'lesegang' | 'frei'

interface LesegangSwitchProps extends Omit<
	React.ComponentProps<typeof ZweiwegeSchalter<Weg>>,
	'value' | 'onValueChange' | 'options'
> {
	isFrei: boolean
	onFreiChange: (isFrei: boolean) => void
}

const OPTIONS = [
	{ value: 'lesegang', label: t('schaubild.weg.lesegang') },
	{ value: 'frei', label: t('schaubild.weg.frei') },
] as const

// Changes between being led through a Schaubild and exploring it freely (issue #370).
function LesegangSwitch({ isFrei, onFreiChange, ...props }: LesegangSwitchProps) {
	function handleValueChange(weg: Weg) {
		onFreiChange(weg === 'frei')
	}

	return (
		<ZweiwegeSchalter
			data-slot="lesegang-switch"
			aria-label={t('schaubild.weg')}
			value={isFrei ? 'frei' : 'lesegang'}
			onValueChange={handleValueChange}
			options={OPTIONS}
			{...props}
		/>
	)
}

export { LesegangSwitch }
