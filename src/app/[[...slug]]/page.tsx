import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { AbschnittDetail } from '@/components/abschnitt/abschnitt-detail'
import { AufsatzDetail } from '@/components/aufsatz/aufsatz-detail'
import { BibliothekListe } from '@/components/bibliothek/bibliothek-liste'
import { ChronikDetail } from '@/components/chronik/chronik-detail'
import { DossierDetail } from '@/components/dossier/dossier-detail'
import { DossierEintragDetail } from '@/components/dossier-eintrag/dossier-eintrag-detail'
import { EinstiegDetail } from '@/components/einstieg/einstieg-detail'
import { EreignisDetail } from '@/components/ereignis/ereignis-detail'
import { KapitelDetail } from '@/components/kapitel/kapitel-detail'
import { LandingpageDetail } from '@/components/landingpage/landingpage-detail'
import { SiteShell } from '@/components/layout/site-shell'
import { LegalDetail } from '@/components/legal/legal-detail'
import { MitwirkendeDetail } from '@/components/mitwirkende/mitwirkende-detail'
import { MosaikBausteinDetail } from '@/components/mosaik-baustein/mosaik-baustein-detail'
import { Breadcrumbs } from '@/components/navigation/breadcrumbs'
import { PreviousNext } from '@/components/navigation/previous-next'
import { SitemapHub } from '@/components/navigation/sitemap-hub'
import { PersonDetail } from '@/components/person/person-detail'
import { RundgaengeHub } from '@/components/rundgang/rundgaenge-hub'
import { RundgangDetail } from '@/components/rundgang/rundgang-detail'
import { StationDetail } from '@/components/rundgang/station-detail'
import { SchaubildDetail } from '@/components/schaubild/schaubild-detail'
import { SchaubildUebersichtDetail } from '@/components/schaubild/schaubild-uebersicht-detail'
import { StadtplanHub } from '@/components/stadt/stadtplan-hub'
import { StartHub } from '@/components/start/start-hub'
import { TeilDetail } from '@/components/teil/teil-detail'
import { ThemaDetail } from '@/components/thema/thema-detail'
import { ThemenHub } from '@/components/thema/themen-hub'
import { ViertelDetail } from '@/components/viertel/viertel-detail'
import { WerkDetail } from '@/components/werk/werk-detail'
import { WerkgeschichteDetail } from '@/components/werkgeschichte/werkgeschichte-detail'
import { ZentrumDetail } from '@/components/zentrum/zentrum-detail'
import type { Seite } from '@/lib/content'
import {
	ATELIER_ID,
	contentGraph,
	LANDINGPAGE_ID,
	placeOf,
	SITEMAP_SEITE_ID,
	urlFromSegments,
	urlSegments,
	WERKGESCHICHTE_ID,
} from '@/lib/content'
import { t } from '@/lib/dictionary'
import { pagefindMeta } from '@/lib/search'
import { documentMetadata } from '@/lib/utils/document-metadata'
import { bodyImageComponents } from '@/mdx-components'

// The two legal Seiten (issue #135): LegalDetail's own Section Title XL and
// Ortsleiste-with-actions layout, not the generic Seite shape every other
// landing Seite below still gets.
const IMPRESSUM_SEITE_ID = 'impressum'
const DATENSCHUTZ_SEITE_ID = 'datenschutz'

// A slug param's segments, joined back into the URL graph.resolveUrl expects
// (ADR-0001: an optional locale segment is part of that URL, not something
// this route parses by hand).
function resolveSlug(slug: string[] | undefined) {
	const resolved = contentGraph().resolveUrl(urlFromSegments(slug ?? []))
	if (!resolved) notFound()
	return resolved
}

// This route serves every Seite, Werk, Teil, Schaubild and overview of Schaubilder, German or localized, and every
// localized document of any other type (issue #36, ADR-0001). These types of the
// Atelier have no dedicated route because the export fails for a dynamic route without a
// page, and the content may hold no Werk (issue #312). A German Viertel,
// Kapitel, … has its own dedicated route, so its only URLs here are
// the prefixed ones, one per `getLocalizedDocuments(locale)` entry for each
// configured locale — none in production, so a production build has no
// prefixed route.
export function generateStaticParams() {
	const graph = contentGraph()
	const german = [
		...graph.seiten,
		...graph.werke,
		...graph.teile,
		...graph.schaubilder,
		...graph.schaubildUebersichten,
	].map(({ url }) => ({ slug: urlSegments(url) }))
	const localized = graph.locales.flatMap((locale) =>
		graph
			.getLocalizedDocuments(locale)
			.map(({ document }) => ({ slug: urlSegments(document.url) })),
	)
	return [...german, ...localized]
}

export async function generateMetadata({ params }: PageProps<'/[[...slug]]'>): Promise<Metadata> {
	const { slug } = await params
	const { document, locale } = resolveSlug(slug)
	return documentMetadata(document, contentGraph().site.name, locale)
}

// A Seite's page: its body plus, on the three area landing Seiten, the list
// of the area's documents. Breadcrumbs and previous/next stay the German
// Navigation under a locale: only the translatable fields a translation can
// set change (issue #36).
async function SeitePage({ seite, locale }: { seite: Seite; locale?: string }) {
	const graph = contentGraph()

	// The Landingpage (issue #328) leads to both Stränge; its MDX body is never rendered.
	if (seite.id === LANDINGPAGE_ID) {
		return (
			<SiteShell documentId={seite.id}>
				<main data-pagefind-meta={`type:${t('search.resultType.seite')}`}>
					<LandingpageDetail seite={seite} />
				</main>
			</SiteShell>
		)
	}

	// The Startseite (issue #129) is its own full-page layout — the StartHub —
	// not the generic Seite shape every other landing Seite below still gets;
	// its MDX body is never rendered.
	if (seite.id === graph.areaIds.start) {
		return (
			<SiteShell documentId={seite.id}>
				<main data-pagefind-meta={`type:${t('search.resultType.seite')}`}>
					<StartHub seite={seite} />
				</main>
			</SiteShell>
		)
	}

	// The Stadtplan-Hub (issue #95) is its own full-page layout — Bild-Hero,
	// Stadtplan and table — not the generic Seite shape every other landing
	// Seite below still gets.
	if (seite.id === graph.areaIds.stadt) {
		return (
			<SiteShell documentId={seite.id}>
				<main data-pagefind-meta={`type:${t('search.resultType.seite')}`}>
					<StadtplanHub seite={seite} locale={locale} />
				</main>
			</SiteShell>
		)
	}

	// The Rundgänge-Hub (issue #119) is its own full-page layout — Bild-Hero,
	// one Rundgang-Eintrag per Rundgang and "So funktioniert ein Rundgang" —
	// not the generic Seite shape every other landing Seite below still gets.
	if (seite.id === graph.areaIds.rundgaenge) {
		return (
			<SiteShell documentId={seite.id}>
				<main data-pagefind-meta={`type:${t('search.resultType.seite')}`}>
					<RundgaengeHub seite={seite} locale={locale} />
				</main>
			</SiteShell>
		)
	}

	// The Themen-Hub (issue #149) is its own full-page layout — Ortsleiste,
	// Seitenkopf, Themen-Triptychon and Rundgänge-Hinweis — not the generic
	// Seite shape every other landing Seite below still gets, and not the
	// placeholder ThemenListe it replaces.
	if (seite.id === graph.areaIds.themen) {
		return (
			<SiteShell documentId={seite.id}>
				<main data-pagefind-meta={`type:${t('search.resultType.seite')}`}>
					<ThemenHub seite={seite} locale={locale} />
				</main>
			</SiteShell>
		)
	}

	// The Bibliothek-Liste (epic #180, issue #182) is its own full-page layout —
	// Ortsleiste, Seitenkopf, tabs and the Listen-Eintrag list — not the
	// generic Seite shape every other landing Seite below still gets, and not
	// the placeholder body it replaces.
	if (seite.id === graph.areaIds.bibliothek) {
		return (
			<SiteShell documentId={seite.id}>
				<main data-pagefind-meta={`type:${t('search.resultType.seite')}`}>
					<BibliothekListe seite={seite} locale={locale} />
				</main>
			</SiteShell>
		)
	}

	// The Chronik (epic #180, issue #187) is its own full-page layout —
	// Ortsleiste, Seitenkopf, the "Meilensteine" timeline and
	// "Arbeitsschwerpunkte" — not the generic Seite shape every other landing
	// Seite below still gets, and not the placeholder body it replaces.
	if (seite.id === graph.areaIds.chronik) {
		return (
			<SiteShell documentId={seite.id}>
				<main data-pagefind-meta={`type:${t('search.resultType.seite')}`}>
					<ChronikDetail seite={seite} locale={locale} />
				</main>
			</SiteShell>
		)
	}

	// The Mitwirkende (issue #221) are their own full-page layout — Ortsleiste,
	// Seitenkopf and the credits of the Team and the Partner — not the generic
	// Seite shape every other landing Seite below still gets.
	if (seite.id === graph.areaIds.mitwirkende) {
		return (
			<SiteShell documentId={seite.id}>
				<main data-pagefind-meta={`type:${t('search.resultType.seite')}`}>
					<MitwirkendeDetail seite={seite} locale={locale} />
				</main>
			</SiteShell>
		)
	}

	// The Einstieg (issue #313), the front page of the Atelier: the list of the Werke.
	if (seite.id === ATELIER_ID) {
		return (
			<SiteShell documentId={seite.id}>
				<main data-pagefind-meta={`type:${t('search.resultType.seite')}`}>
					<EinstiegDetail seite={seite} locale={locale} />
				</main>
			</SiteShell>
		)
	}

	// The Werkgeschichte (issue #321) has its own layout: the timeline over every Werk.
	if (seite.id === WERKGESCHICHTE_ID) {
		return (
			<SiteShell documentId={seite.id}>
				<main data-pagefind-meta={`type:${t('search.resultType.seite')}`}>
					<WerkgeschichteDetail seite={seite} locale={locale} />
				</main>
			</SiteShell>
		)
	}

	// The Sitemap page (issue #136) is its own full-page layout — Breadcrumbs,
	// Section Title XL and the restyled, generated Sitemap list, nothing else —
	// not the generic Seite shape every other landing Seite below still gets;
	// its MDX body is never rendered.
	if (seite.id === SITEMAP_SEITE_ID) {
		return (
			<SiteShell documentId={seite.id}>
				<main data-pagefind-meta={`type:${t('search.resultType.seite')}`}>
					<SitemapHub seite={seite} />
				</main>
			</SiteShell>
		)
	}

	// The two legal Seiten (issue #135) get their own layout — see
	// IMPRESSUM_SEITE_ID/DATENSCHUTZ_SEITE_ID above.
	if (seite.id === IMPRESSUM_SEITE_ID || seite.id === DATENSCHUTZ_SEITE_ID) {
		return (
			<SiteShell documentId={seite.id}>
				<main data-pagefind-meta={`type:${t('search.resultType.seite')}`}>
					<LegalDetail seite={seite} locale={locale} />
				</main>
			</SiteShell>
		)
	}

	const Body = await graph.getBody(seite.id, locale)

	return (
		<SiteShell documentId={seite.id}>
			<main data-pagefind-meta={`type:${t('search.resultType.seite')}`}>
				<Breadcrumbs items={graph.getBreadcrumbs(seite.id)} />
				<h1>{seite.title}</h1>
				<Body components={bodyImageComponents(seite.id)} />
				<PreviousNext previous={graph.getPrevious(seite.id)} next={graph.getNext(seite.id)} />
			</main>
		</SiteShell>
	)
}

export default async function Page({ params }: PageProps<'/[[...slug]]'>) {
	const { slug } = await params
	const resolved = resolveSlug(slug)
	const { locale } = resolved

	switch (resolved.kind) {
		case 'viertel':
			return (
				<SiteShell documentId={resolved.document.id}>
					<main data-pagefind-meta={`type:${t('search.resultType.viertel')}`}>
						<ViertelDetail viertel={resolved.document} locale={locale} />
					</main>
				</SiteShell>
			)
		case 'zentrum':
			return (
				<SiteShell documentId={resolved.document.id}>
					<main data-pagefind-meta={`type:${t('search.resultType.zentrum')}`}>
						<ZentrumDetail zentrum={resolved.document} locale={locale} />
					</main>
				</SiteShell>
			)
		case 'aufsatz':
			return (
				<SiteShell documentId={resolved.document.id}>
					<main
						data-pagefind-meta={pagefindMeta(t('aufsatz.type'), placeOf(contentGraph(), resolved))}
					>
						<AufsatzDetail aufsatz={resolved.document} locale={locale} />
					</main>
				</SiteShell>
			)
		case 'dossier':
			return (
				<SiteShell documentId={resolved.document.id}>
					<main
						data-pagefind-meta={pagefindMeta(
							t('search.resultType.dossier'),
							placeOf(contentGraph(), resolved),
						)}
					>
						<DossierDetail dossier={resolved.document} locale={locale} />
					</main>
				</SiteShell>
			)
		case 'dossierEintrag':
			return (
				<SiteShell documentId={resolved.document.id}>
					<main
						data-pagefind-meta={pagefindMeta(
							t('search.resultType.dossierEintrag'),
							placeOf(contentGraph(), resolved),
						)}
					>
						<DossierEintragDetail eintrag={resolved.document} locale={locale} />
					</main>
				</SiteShell>
			)
		case 'ereignis':
			return (
				<SiteShell documentId={resolved.document.id}>
					<main data-pagefind-meta={`type:${t('search.resultType.ereignis')}`}>
						<EreignisDetail ereignis={resolved.document} locale={locale} />
					</main>
				</SiteShell>
			)
		case 'person':
			return (
				<SiteShell documentId={resolved.document.id}>
					<main data-pagefind-meta={`type:${t('search.resultType.person')}`}>
						<PersonDetail person={resolved.document} locale={locale} />
					</main>
				</SiteShell>
			)
		case 'mosaikBaustein':
			return (
				<SiteShell documentId={resolved.document.id}>
					<main
						data-pagefind-meta={pagefindMeta(
							t('search.resultType.mosaikBaustein'),
							placeOf(contentGraph(), resolved),
						)}
					>
						<MosaikBausteinDetail mosaikBaustein={resolved.document} locale={locale} />
					</main>
				</SiteShell>
			)
		case 'kapitel':
			return (
				<SiteShell documentId={resolved.document.id}>
					<main
						data-pagefind-meta={pagefindMeta(
							t('search.resultType.kapitel'),
							placeOf(contentGraph(), resolved),
						)}
					>
						<KapitelDetail kapitel={resolved.document} locale={locale} />
					</main>
				</SiteShell>
			)
		case 'abschnitt':
			return (
				<SiteShell documentId={resolved.document.id}>
					<main
						data-pagefind-meta={pagefindMeta(
							t('search.resultType.abschnitt'),
							placeOf(contentGraph(), resolved),
						)}
					>
						<AbschnittDetail abschnitt={resolved.document} locale={locale} />
					</main>
				</SiteShell>
			)
		case 'thema':
			return (
				<SiteShell documentId={resolved.document.id}>
					<main data-pagefind-meta={`type:${t('search.resultType.thema')}`}>
						<ThemaDetail thema={resolved.document} locale={locale} />
					</main>
				</SiteShell>
			)
		case 'rundgang':
			return (
				<SiteShell documentId={resolved.document.id}>
					<main data-pagefind-meta={`type:${t('search.resultType.rundgang')}`}>
						<RundgangDetail rundgang={resolved.document} locale={locale} />
					</main>
				</SiteShell>
			)
		case 'station':
			// A Station page (issue #120) has its own Rundgang-Leiste in place of
			// the site Header and Footer, so this is the one case SiteShell skips.
			return (
				<main data-pagefind-meta={`type:${t('search.resultType.station')}`}>
					<StationDetail station={resolved.document} locale={locale} />
				</main>
			)
		case 'werk':
			return (
				<SiteShell documentId={resolved.document.id}>
					<main data-pagefind-meta={`type:${t('search.resultType.werk')}`}>
						<WerkDetail werk={resolved.document} locale={locale} />
					</main>
				</SiteShell>
			)
		case 'teil':
			return (
				<SiteShell documentId={resolved.document.id}>
					<main data-pagefind-meta={`type:${t('search.resultType.teil')}`}>
						<TeilDetail teil={resolved.document} locale={locale} />
					</main>
				</SiteShell>
			)
		case 'schaubild':
			return (
				<SiteShell documentId={resolved.document.id} layout="buehne">
					<main
						data-pagefind-meta={`type:${t('search.resultType.schaubild')}`}
						className="flex flex-1 flex-col"
					>
						<SchaubildDetail schaubild={resolved.document} locale={locale} />
					</main>
				</SiteShell>
			)
		case 'schaubildUebersicht':
			return (
				<SiteShell documentId={resolved.document.id}>
					<main data-pagefind-meta={`type:${t('search.resultType.schaubildUebersicht')}`}>
						<SchaubildUebersichtDetail uebersicht={resolved.document} locale={locale} />
					</main>
				</SiteShell>
			)
		case 'seite':
			return <SeitePage seite={resolved.document} locale={locale} />
	}
}

export const dynamicParams = false
