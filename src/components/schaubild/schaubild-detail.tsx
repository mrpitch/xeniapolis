import { cn } from 'cn'
import type * as React from 'react'

import { AbbildungVergleich } from '@/components/schaubild/abbildung-vergleich'
import { GruppenLeiste } from '@/components/schaubild/gruppen-leiste'
import { HerkunftLink } from '@/components/schaubild/herkunft-link'
import { SchaubildBuehne } from '@/components/schaubild/schaubild-buehne'
import { SchaubildLink } from '@/components/schaubild/schaubild-link'
import { planWidth, stillScene, STRIP_WIDTH } from '@/components/schaubild/still-scene'
import type { GruppenEintrag, Schaubild } from '@/lib/content'
import { contentAssetUrl, contentGraph } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { kindsIn, tieLesegang, withSmallImages } from '@/lib/schaubild'

interface SchaubildDetailProps extends React.ComponentProps<'div'> {
	schaubild: Schaubild
	locale?: string
}

const BACK_CLASS = 'text-sm text-primary underline underline-offset-4'

// The way out of a Schaubild: to its place in the Werk, or, without an Abbildung, to the
// Schaubild it lies in (issue #366).
function wayBack({ stelle }: Schaubild, deck: Schaubild | undefined) {
	if (stelle?.title !== undefined) {
		return { url: stelle.url, label: t('schaubild.zumAbschnitt', { titel: stelle.title }) }
	}
	if (stelle) return { url: stelle.url, label: t('schaubild.zumTeil') }
	return deck && { url: deck.url, label: t('schaubild.zumSchaubild', { titel: deck.title }) }
}

// The embedded slides on this sheet that are Schaubilder of its group.
function miniaturenOf({ scene }: Schaubild, gruppe: readonly GruppenEintrag[]) {
	return scene.nodes.flatMap((node) => {
		if (node.kind !== 'frame' || node.hash === undefined) return []
		const eintrag = gruppe.find(
			({ lage, schaubild }) => lage === 'liegtDarin' && schaubild.scene.hash === node.hash,
		)
		if (!eintrag) return []
		const { id, x, y, width, height } = node
		const { nummer, schaubild } = eintrag
		return [{ id, x, y, width, height, nummer, url: schaubild.url, title: schaubild.title }]
	})
}

// The page of a Schaubild (issue #359): the line of its group, the way back, its title, and
// the drawing on a stage that takes the rest of the window (SiteShell, `buehne`). In a
// window too low for it the page scrolls instead of losing the picture.
function SchaubildDetail({ schaubild, locale, className, ...props }: SchaubildDetailProps) {
	const { id, werkId, title, description, draft, abbildung, gruppeId, scene, lesegang } = schaubild
	const graph = contentGraph()
	const gruppe = graph.getSchaubildGruppe(id, locale)
	const verwandte = graph.getVerwandteSchaubilder(id, locale)
	const withTab = new Set([id, ...gruppe.map(({ schaubild: item }) => item.id)])
	const herkunftZiele = graph
		.getSchaubilderByWerk(werkId)
		.filter((item) => item.lesegang && !withTab.has(item.id))
		.map((item) => {
			const { url, title: titel } = graph.getSchaubild(item.id, locale) ?? item
			return { url, title: titel, count: item.lesegang?.blickpunkte.length ?? 0 }
		})
	const verweiseCountById = new Map(
		verwandte.map(({ schaubild: item, verweise }) => [item.id, verweise.length]),
	)
	const back = wayBack(schaubild, gruppeId ? graph.getSchaubild(gruppeId, locale) : undefined)
	// For the check before the release (ADR-0009): a release has neither the Draft nor this view.
	const hasVergleich = process.env.NODE_ENV === 'development' && draft
	// The words that find a sentence in the Werk are in its address already.
	const tied =
		lesegang &&
		tieLesegang(
			lesegang.blickpunkte.map(({ suchworte: _, ...blickpunkt }) => blickpunkt),
			scene.nodes,
		)
	return (
		<div
			// Zoom, drawing and the place of the line start anew on the next Schaubild.
			key={id}
			data-slot="schaubild-detail"
			className={cn('flex min-h-0 flex-1 flex-col', className)}
			{...props}
		>
			{gruppe.length > 0 && (
				<GruppenLeiste
					eintraege={gruppe.map(({ nummer, lage, schaubild: item }) => ({
						nummer,
						lage,
						url: item.url,
						title: item.title,
						verweiseCount: verweiseCountById.get(item.id) ?? 0,
						imageBase: contentAssetUrl(item.id),
						still: withSmallImages(stillScene(item.scene, STRIP_WIDTH)),
					}))}
				/>
			)}
			<SchaubildBuehne
				scene={scene}
				still={stillScene(scene, planWidth(scene))}
				imageBase={contentAssetUrl(id)}
				label={description}
				kinds={kindsIn(scene.nodes)}
				miniaturen={miniaturenOf(schaubild, gruppe)}
				verwandte={verwandte.map(({ schaubild: item, verweise }) => ({
					url: item.url,
					title: item.title,
					verweise,
				}))}
				lesegang={
					lesegang && tied && { introduction: lesegang.introduction, blickpunkte: tied.lesegang }
				}
				beschriftungen={tied?.beschriftungen}
				beside={
					hasVergleich &&
					abbildung && <AbbildungVergleich src={abbildung.bildUrl} alt={description} />
				}
			>
				<div className="flex flex-col items-start gap-1">
					{back && (
						<SchaubildLink href={back.url} isReturn data-pagefind-ignore="" className={BACK_CLASS}>
							{back.label}
						</SchaubildLink>
					)}
					<HerkunftLink ziele={herkunftZiele} data-pagefind-ignore="" className={BACK_CLASS} />
					<h1 className="font-heading text-xl text-foreground lg:text-2xl">{title}</h1>
				</div>
			</SchaubildBuehne>
		</div>
	)
}

export { SchaubildDetail }
