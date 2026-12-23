'use client'

import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { t } from '@/lib/dictionary'

import { WegePopover } from './wege-popover'
import { useWiederkehrEintraege, type WiederkehrDaten } from './wiederkehr-eintraege'

interface WegeMenuStatusProps {
	daten: WiederkehrDaten
	className?: string
}

// "Ihre Wege" in the header: every Rundgang and Themen-Weg the reader
// started, newest first, on every page of the Wissensstadt. Renders nothing until the reader's
// own visits are known after hydration, and nothing at all without a
// Lesezeichen, so an Erstbesuch sees the plain header.
function WegeMenuStatus({ daten, className }: WegeMenuStatusProps) {
	const eintraege = useWiederkehrEintraege(daten)
	if (!eintraege || eintraege.length === 0) return null

	return (
		<WegePopover
			eintraege={eintraege}
			triggerClassName={buttonVariants({ variant: 'ghost', className })}
		>
			{t('wiederkehr.menu.label')}
			<Badge aria-label={t('wiederkehr.menu.anzahl', { count: eintraege.length })}>
				{eintraege.length}
			</Badge>
		</WegePopover>
	)
}

export { WegeMenuStatus }
