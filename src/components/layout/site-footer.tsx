import { Footer } from '@/components/layout/footer'
import { Wortmarke } from '@/components/layout/wortmarke'
import { contentGraph } from '@/lib/content'
import { t } from '@/lib/dictionary'

// The site Footer with its columns, one per Strang and one for the legal pages:
// SiteShell's own, and a Station page's, which has its own Rundgang-Leiste
// instead of the Header but still ends in it. `documentId` is the page's
// document, whose Strang the Wortmarke shows; the columns are the same on every page.
function SiteFooter({ documentId }: { documentId: string | undefined }) {
	const graph = contentGraph()
	const { tagline, homeUrl } = graph.getHeader(documentId)
	return (
		<Footer
			wortmarke={<Wortmarke name={graph.site.name} tagline={tagline} homeUrl={homeUrl} />}
			copyright={graph.site.copyright}
			repositoryUrl={graph.site.repository}
			columns={[
				...graph.strangMenus,
				{ label: t('layout.footerLegalHeading'), links: graph.getMenu('footer-legal') },
			]}
		/>
	)
}

export { SiteFooter }
