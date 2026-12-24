'use client'

import * as React from 'react'

import { InhaltsBaum, type WerkInhalt } from '@/components/teil/inhalts-baum'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { t } from '@/lib/dictionary'
import { WIDE_SCREEN } from '@/lib/hooks/use-is-wide'

interface InhaltsSheetProps extends React.ComponentProps<typeof SheetTrigger>, WerkInhalt {
	readonly currentUeberschriftId?: string
	readonly onUeberschriftOpen: (id: string) => void
}

// Xenia / Werk / Inhalts-Leiste (Figma 37123:11478, Form=Sheet) with the button that
// opens it: what the column shows from 1024px, on a sheet from the lower edge. It
// closes when the reader opens a chapter or a Teil, and once the column is there.
function InhaltsSheet({
	werke,
	werk,
	teile,
	currentTeilId,
	currentUeberschriftId,
	onUeberschriftOpen,
	...props
}: InhaltsSheetProps) {
	const [isOpen, setIsOpen] = React.useState(false)

	React.useEffect(() => {
		// Where the column replaces the bar and its sheet.
		const isWide = window.matchMedia(WIDE_SCREEN)
		function handleChange() {
			setIsOpen(false)
		}
		isWide.addEventListener('change', handleChange)
		return () => isWide.removeEventListener('change', handleChange)
	}, [])

	function handleOpenChange(open: boolean) {
		setIsOpen(open)
	}

	function handleTeilOpen() {
		setIsOpen(false)
	}

	function handleUeberschriftOpen(id: string) {
		setIsOpen(false)
		onUeberschriftOpen(id)
	}

	return (
		<Sheet open={isOpen} onOpenChange={handleOpenChange}>
			<SheetTrigger
				data-slot="inhalts-sheet"
				render={<Button variant="outline" size="sm" className="h-11 text-sm noscript:hidden" />}
				{...props}
			>
				<Icon iconName="menuLeft" data-icon="inline-start" />
				{t('leseseite.inhalt')}
			</SheetTrigger>
			<SheetContent
				side="bottom"
				showCloseButton={false}
				className="rounded-t-lg bg-background px-5 pt-5 pb-8 text-foreground data-[side=bottom]:h-9/10 data-[side=bottom]:border-t-0 md:data-[side=bottom]:h-7/8"
			>
				<div className="flex items-center justify-between gap-3">
					<SheetTitle className="font-heading text-2xl font-normal tracking-tight">
						{t('leseseite.inhalt')}
					</SheetTitle>
					<SheetClose
						render={<Button variant="outline" size="icon" className="size-11" />}
						aria-label={t('sheet.close')}
					>
						<Icon iconName="x" />
					</SheetClose>
				</div>
				<InhaltsBaum
					werke={werke}
					werk={werk}
					teile={teile}
					currentTeilId={currentTeilId}
					currentUeberschriftId={currentUeberschriftId}
					onUeberschriftOpen={handleUeberschriftOpen}
					onTeilOpen={handleTeilOpen}
				/>
			</SheetContent>
		</Sheet>
	)
}

export { InhaltsSheet }
