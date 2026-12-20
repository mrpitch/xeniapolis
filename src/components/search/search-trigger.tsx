'use client'

import { Dialog } from '@base-ui/react/dialog'
import { cn } from 'cn'
import type * as React from 'react'

import { searchDialogHandle } from '@/components/search/search-dialog-handle'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import { t } from '@/lib/dictionary'
import { useHydrated } from '@/lib/hooks/use-hydrated'

// The Suche icon button, first item of the Werkzeugleiste in both Header
// variants (Figma T18 · Suche · Entscheidung und Verhalten). Without
// JavaScript the dialog can never open, so this stays hidden until
// hydrated, and `useHydrated`'s own server-rendered "false" lets the
// adjacent `<noscript>` note show in its place (acceptance: "No search
// button without JavaScript, or a note that search needs it").
function SearchTrigger({ className, ...props }: React.ComponentProps<'button'>) {
	const hydrated = useHydrated()

	return (
		<>
			<Dialog.Trigger
				handle={searchDialogHandle}
				render={
					<Button
						variant="ghost"
						size="icon"
						aria-label={t('search.openSearch')}
						aria-keyshortcuts="Control+K Meta+K"
						className={cn(!hydrated && 'hidden', className)}
						{...props}
					/>
				}
			>
				<Icon iconName="search" />
			</Dialog.Trigger>
			{!hydrated && <noscript>{t('search.needsJavaScript')}</noscript>}
		</>
	)
}

export { SearchTrigger }
