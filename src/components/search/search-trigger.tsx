'use client'

import { cn } from 'cn'
import type * as React from 'react'

import { searchDialogHandle } from '@/components/search/search-dialog-handle'
import { Button } from '@/components/ui/button'
import { DialogTrigger } from '@/components/ui/dialog'
import { Icon } from '@/components/ui/icons'
import { t } from '@/lib/dictionary'
import { useHydrated } from '@/lib/hooks/use-hydrated'

// The Suche icon button, first item of the Werkzeugleiste in both Header
// variants (Figma T18 · Suche · Entscheidung und Verhalten). Without
// JavaScript the dialog can never open, so this stays hidden until
// hydrated, and `useHydrated`'s own server-rendered "false" lets the
// adjacent `<noscript>` note show in its place (acceptance: "No search
// button without JavaScript, or a note that search needs it"). On a phone the note
// has no room beside the Wortmarke, so there it is only the missing button.
function SearchTrigger({ className, ...props }: React.ComponentProps<'button'>) {
	const hydrated = useHydrated()

	return (
		<>
			<DialogTrigger
				handle={searchDialogHandle}
				render={
					<Button
						variant="ghost"
						size="icon"
						data-search-trigger=""
						aria-label={t('search.openSearch')}
						aria-keyshortcuts="Control+K Meta+K"
						className={cn(!hydrated && 'hidden', className)}
						{...props}
					/>
				}
			>
				<Icon iconName="search" />
			</DialogTrigger>
			{!hydrated && <noscript className="hidden sm:inline">{t('search.needsJavaScript')}</noscript>}
		</>
	)
}

export { SearchTrigger }
