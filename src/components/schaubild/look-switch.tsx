import type * as React from 'react'

import type { Look } from '@/components/schaubild/kartei-look'
import { ZweiwegeSchalter } from '@/components/schaubild/zweiwege-schalter'
import { t } from '@/lib/dictionary'

interface LookSwitchProps extends Omit<
	React.ComponentProps<typeof ZweiwegeSchalter<Look>>,
	'value' | 'onValueChange' | 'options'
> {
	look: Look
	onLookChange: (look: Look) => void
}

const OPTIONS = [
	{ value: 'kartei', label: t('schaubild.look.kartei') },
	{ value: 'original', label: t('schaubild.look.original') },
] as const

// Changes between the two drawings of a Schaubild (ADR-0009, issue #361).
function LookSwitch({ look, onLookChange: handleLookChange, ...props }: LookSwitchProps) {
	return (
		<ZweiwegeSchalter
			data-slot="look-switch"
			aria-label={t('schaubild.look')}
			value={look}
			onValueChange={handleLookChange}
			options={OPTIONS}
			{...props}
		/>
	)
}

export { LookSwitch }
