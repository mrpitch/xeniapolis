import Link from 'next/link'

import { PageSection } from '@/components/layout/page-section'
import { SiteShell } from '@/components/layout/site-shell'
import { buttonVariants } from '@/components/ui/button'
import { contentGraph, ROOT_STRANG } from '@/lib/content'
import { t } from '@/lib/dictionary'

// The 404 page. RootLayout renders neither Header nor Footer (a Station page
// has its own Rundgang-Leiste instead, issue #120), so the 404 wraps itself
// in SiteShell directly: it sits outside the (site) route group (issue #139)
// so it keeps catching a notFound() thrown from a route outside that group
// too, such as the Station route or the catch-all route.
export default function NotFound() {
	return (
		<SiteShell documentId={undefined}>
			<main data-pagefind-ignore="">
				<PageSection className="flex flex-col items-start gap-6">
					<h1 className="heading-lg text-foreground">{t('notFound.heading')}</h1>
					<p className="text-muted-foreground">{t('notFound.text')}</p>
					<Link href={contentGraph().getFrontPage(ROOT_STRANG).url} className={buttonVariants()}>
						{t('notFound.home')}
					</Link>
				</PageSection>
			</main>
		</SiteShell>
	)
}
