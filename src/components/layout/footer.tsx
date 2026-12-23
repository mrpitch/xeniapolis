import { cn } from 'cn'
import Link from 'next/link'
import type * as React from 'react'
import { useId } from 'react'

import { Container } from '@/components/layout/container'
import { buttonVariants } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import type { MenuLink } from '@/lib/content'
import { t } from '@/lib/dictionary'

interface FooterColumn {
	label: string
	links: readonly MenuLink[]
}

interface FooterProps extends React.ComponentProps<'footer'> {
	wortmarke: React.ReactNode
	copyright: string
	repositoryUrl: string
	columns: readonly FooterColumn[]
}

// A footer link is a Button link instance, size sm (Kartei design system,
// Navigation; Figma 36694:29802), at the 14px, in the muted foreground and
// without the side padding the Figma footer sets. `external` opens the GitHub
// link (issue #164) in a new tab, since it leaves the site; no other footer
// link does.
function FooterLink({
	url,
	label,
	external = false,
}: {
	url: string
	label: string
	external?: boolean
}) {
	return (
		<Link
			href={url}
			target={external ? '_blank' : undefined}
			rel={external ? 'noopener noreferrer' : undefined}
			className={cn(
				buttonVariants({ variant: 'link', size: 'sm' }),
				'px-0 text-sm text-muted-foreground hover:text-foreground',
			)}
		>
			{label}
		</Link>
	)
}

// Xenia / Site / Footer (Figma 36622:8814): the Wortmarke and the columns, a
// Separator, then the copyright line. From `lg` the Wortmarke and the columns
// share the row in equal parts, however many there are; below that everything
// is stacked and centred.
function Footer({
	wortmarke,
	copyright,
	repositoryUrl,
	columns,
	className,
	...props
}: FooterProps) {
	const id = useId()

	return (
		<footer
			data-slot="footer"
			className={cn('section-padding-y bg-background text-sm', className)}
			{...props}
		>
			<Container className="flex flex-col gap-12 lg:gap-16">
				<nav
					data-slot="footer-menu"
					aria-label={t('layout.footerMenu')}
					className="flex flex-col items-center gap-12 lg:grid lg:auto-cols-fr lg:grid-flow-col lg:items-start lg:gap-6"
				>
					<div>{wortmarke}</div>
					{columns.map((column, index) => (
						<div
							data-slot="footer-column"
							key={column.label}
							className="flex flex-col items-center gap-4 lg:items-start"
						>
							<p id={`${id}-${index}`} className="text-base font-medium text-foreground">
								{column.label}
							</p>
							<ul
								aria-labelledby={`${id}-${index}`}
								className="flex flex-col items-center gap-1 lg:items-start"
							>
								{column.links.map((link) => (
									<li key={link.url}>
										<FooterLink url={link.url} label={link.label} />
									</li>
								))}
							</ul>
						</div>
					))}
				</nav>
				<Separator
					role="presentation"
					className="relative left-1/2 -translate-x-1/2 bg-secondary data-horizontal:h-1 data-horizontal:w-screen"
				/>
				<div className="flex flex-col items-center gap-4 text-center lg:flex-row lg:gap-8 lg:text-left">
					<p className="text-muted-foreground">{copyright}</p>
					<FooterLink url={repositoryUrl} label={t('layout.github.label')} external />
				</div>
			</Container>
		</footer>
	)
}

export { Footer }
