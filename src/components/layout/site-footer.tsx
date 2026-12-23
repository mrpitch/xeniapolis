import { Footer } from '@/components/layout/footer'
import { Wortmarke } from '@/components/layout/wortmarke'
import { contentGraph } from '@/lib/content'

// The site Footer with its menus: SiteShell's own, and a Station page's, which
// has its own Rundgang-Leiste instead of the Header but still ends in it.
// `documentId` is the page's document, whose Strang the Wortmarke shows.
function SiteFooter({ documentId }: { documentId: string | undefined }) {
	const graph = contentGraph()
	const { tagline, homeUrl } = graph.getHeader(documentId)
	return (
		<Footer
			wortmarke={<Wortmarke name={graph.site.name} tagline={tagline} homeUrl={homeUrl} />}
			copyright={graph.site.copyright}
			repositoryUrl={graph.site.repository}
			groups={graph.getMenu('footer')}
			legalMenu={graph.getMenu('footer-legal')}
		/>
	)
}

export { SiteFooter }
