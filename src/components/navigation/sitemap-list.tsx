import { cn } from 'cn'
import Link from 'next/link'
import type * as React from 'react'

import type { NavigationNode } from '@/lib/content'
import { contentGraph } from '@/lib/content'
import { t } from '@/lib/dictionary'

// `split` runs the top-level list in two CSS columns from `lg` for the wide first
// column. An entry with pages of its own may break between them: the Bibliothek
// is longer than all other entries together.
function SitemapBranch({
	nodes,
	split = false,
	nested = false,
}: {
	nodes: readonly NavigationNode[]
	split?: boolean
	nested?: boolean
}) {
	return (
		<ul
			className={cn(
				'list-disc pl-5 marker:text-muted-foreground',
				split
					? 'lg:columns-2 lg:gap-x-10 [&_li:not(:has(li))]:break-inside-avoid [&>li]:mb-3'
					: 'flex flex-col gap-3',
				nested && 'mt-3',
			)}
		>
			{nodes.map((node) => (
				<li key={node.id}>
					<Link href={node.url} className="text-muted-foreground hover:text-foreground">
						{node.title}
					</Link>
					{node.children.length > 0 && <SitemapBranch nodes={node.children} nested />}
				</li>
			))}
		</ul>
	)
}

// One Strang, or the shared pages: a heading over its pages, nested as the
// Sitemap tree nests them. `wide` is the first column, which spans two of the
// three from `lg` and splits its list across them.
function SitemapColumn({
	title,
	nodes,
	wide = false,
}: {
	title: string
	nodes: readonly NavigationNode[]
	wide?: boolean
}) {
	return (
		<div data-slot="sitemap-column" className={cn('flex flex-col gap-4', wide && 'lg:col-span-2')}>
			<h2 className="heading-sm text-foreground">{title}</h2>
			<SitemapBranch nodes={nodes} split={wide} />
		</div>
	)
}

// Unlike Breadcrumbs/PreviousNext, this reads the content graph itself
// (issue #34): it's placed by the Sitemap Seite's own full-page layout
// (SitemapHub), which holds the graph for its own breadcrumbs but doesn't
// pass this list its groups. They hold every published page, so a new document
// needs no entry anywhere to appear here.
function SitemapList({ className, ...props }: React.ComponentProps<'nav'>) {
	const graph = contentGraph()
	const columns = graph.sitemapGroups.map(({ strang, nodes }) => ({
		title:
			strang === 'shared' ? t('navigation.sitemapShared') : graph.site.straenge[strang].tagline,
		nodes,
	}))
	const [first, ...others] = columns

	return (
		<nav
			data-slot="sitemap-list"
			aria-label={t('navigation.sitemap')}
			className={cn('grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-3', className)}
			{...props}
		>
			{first && <SitemapColumn title={first.title} nodes={first.nodes} wide />}
			<div data-slot="sitemap-more" className="flex flex-col gap-10">
				{others.map((column) => (
					<SitemapColumn key={column.title} title={column.title} nodes={column.nodes} />
				))}
			</div>
		</nav>
	)
}

export { SitemapList }
