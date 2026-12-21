import { cn } from 'cn'
import type * as React from 'react'

import { DarstellungSwitch } from '@/components/layout/darstellung-switch'
import { GithubLink } from '@/components/layout/github-link'
import { SearchTrigger } from '@/components/search/search-trigger'

interface WerkzeugleisteProps extends React.ComponentProps<'div'> {
	repositoryUrl: string
}

// The header Werkzeugleiste (glossary: Werkzeugleiste): icon buttons that
// call a site service rather than lead to content. The Suche trigger (issue
// #281), first item, then the Darstellung control (issue #163) and the
// GitHub link (issue #164). Stays a Server Component since SearchTrigger
// and DarstellungSwitch are the only parts that need the browser.
//
// Below 428px, a conservative floor under the Wortmarke, this and the
// burger's combined mobile navbar row (issue #164), the GitHub link hides
// here — MobileHeader renders the same link in the panel below that width
// instead, so it never goes missing if a longer site name or tagline closes
// the gap.
function Werkzeugleiste({ repositoryUrl, className, ...props }: WerkzeugleisteProps) {
	return (
		<div data-slot="werkzeugleiste" className={cn('flex items-center gap-2', className)} {...props}>
			<SearchTrigger />
			<DarstellungSwitch />
			<GithubLink url={repositoryUrl} className="hidden min-[428px]:flex" />
		</div>
	)
}

export { Werkzeugleiste }
