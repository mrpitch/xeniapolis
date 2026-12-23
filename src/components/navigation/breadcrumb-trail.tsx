import Link from 'next/link'
import type * as React from 'react'
import { Fragment } from 'react'

import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import type { NavigationLink } from '@/lib/content'

interface BreadcrumbTrailProps extends React.ComponentProps<typeof Breadcrumb> {
	// graph.getBreadcrumbs's own trail, front page first (graph.ts) — it doesn't show
	// here by default (issue #82, Figma): the Ortsleiste and the Ebenen-Leiste both start
	// their breadcrumb at the area's own hub Seite (Stadtplan, Rundgänge,
	// Themen), not at the front page.
	breadcrumbs: readonly NavigationLink[]
	// The Atelier has no area hubs: its trail starts at the Einstieg, its front page
	// (Figma 37129:8266).
	showFrontPage?: boolean
}

// The breadcrumb trail shared by the Ortsleiste (issue #82) and the
// Ebenen-Leiste (issue #85): the last item plain text, every other item a
// link, separated by a chevron.
function BreadcrumbTrail({ breadcrumbs, showFrontPage = false, ...props }: BreadcrumbTrailProps) {
	const trail = showFrontPage ? breadcrumbs : breadcrumbs.slice(1)
	const current = trail.at(-1)

	return (
		<Breadcrumb {...props}>
			<BreadcrumbList>
				{trail.map((item, index) => (
					<Fragment key={item.id}>
						{index > 0 && <BreadcrumbSeparator />}
						<BreadcrumbItem>
							{item.id === current?.id ? (
								<BreadcrumbPage>{item.title}</BreadcrumbPage>
							) : (
								<BreadcrumbLink render={<Link href={item.url} />}>{item.title}</BreadcrumbLink>
							)}
						</BreadcrumbItem>
					</Fragment>
				))}
			</BreadcrumbList>
		</Breadcrumb>
	)
}

export { BreadcrumbTrail }
