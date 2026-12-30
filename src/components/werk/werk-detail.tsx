import Link from 'next/link'
import * as React from 'react'

import { Ortsleiste } from '@/components/navigation/ortsleiste'
import { Tagline } from '@/components/pro-blocks/landing-page/tagline'
import { buttonVariants } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import { MonoLabel } from '@/components/ui/mono-label'
import { RichText } from '@/components/ui/rich-text'
import { Begleittexte } from '@/components/werk/begleittexte'
import { Gliederung } from '@/components/werk/gliederung'
import { SchaubilderHinweis } from '@/components/werk/schaubilder-hinweis'
import { TeilVermerke } from '@/components/werk/teil-vermerke'
import { TeilZeile } from '@/components/werk/teil-zeile'
import { formatEyebrow, formatStand } from '@/components/werk/umfang'
import { vermerkeOf } from '@/components/werk/vermerke-of'
import { WerkLink } from '@/components/werk/werk-link'
import type { Teil, Werk } from '@/lib/content'
import { contentGraph } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { bodyImageComponents } from '@/mdx-components'

interface WerkDetailProps extends React.ComponentProps<'div'> {
	werk: Werk
	locale?: string
}

function startLabel(teile: readonly Teil[]): string {
	const [first] = teile
	if (teile.length === 1 || first.rolle === 'anhang') return t('werk.lesen')
	if (first.number === undefined) return t('werk.beginnen.prolog')
	return t('werk.beginnen.teil', { number: first.number })
}

interface WerkKopfProps {
	werk: Werk
	teile: readonly Teil[]
	werkgeschichteUrl?: string
}

function WerkKopf({ werk, teile, werkgeschichteUrl }: WerkKopfProps) {
	return (
		// 608px: the width of the head in Figma (37140:22825).
		// eslint-disable-next-line restrictions/arbitrary-size-classes
		<div data-slot="werk-kopf" className="flex max-w-[608px] flex-col gap-6">
			<MonoLabel>{formatEyebrow(teile)}</MonoLabel>
			<div className="flex flex-col gap-5">
				<h1 className="heading-lg text-foreground">{werk.title}</h1>
				<p className="text-lg leading-relaxed text-muted-foreground">{werk.untertitel}</p>
			</div>
			<div className="flex flex-col gap-1 text-sm">
				<p className="font-medium text-foreground">{werk.autor}</p>
				<p className="text-muted-foreground">{werk.entstehung}</p>
			</div>
			<div className="flex flex-col gap-1">
				{/* Kept out of the index: an excerpt would give the date and length. */}
				<p data-pagefind-ignore="" className="font-mono text-xs text-muted-foreground">
					{formatStand(werk.stand, teile)}
				</p>
				{werkgeschichteUrl && (
					<WerkLink href={werkgeschichteUrl} data-pagefind-ignore="">
						{t('werk.werkgeschichte.link')}
					</WerkLink>
				)}
			</div>
			<Link
				href={teile[0].url}
				className={buttonVariants({
					className: 'h-11 self-start md:h-8',
				})}
			>
				{startLabel(teile)}
				<Icon iconName="arrowRight" data-icon="inline-end" />
			</Link>
		</div>
	)
}

// A Werk with one Teil has no list of Teile: its chapters stand here directly,
// with the subchapters shown.
function EinTeilInhalt({ teil }: { teil: Teil }) {
	const labelId = React.useId()
	return (
		<section data-slot="werk-inhalt" className="flex flex-col gap-3">
			{/* eslint-disable-next-line jsx-a11y/heading-has-content */}
			<Tagline render={<h2 id={labelId} />}>{t('werk.inhalt')}</Tagline>
			<TeilVermerke teil={teil} />
			{teil.outline.length > 0 && (
				<Gliederung teilUrl={teil.url} outline={teil.outline} describedBy={labelId} defaultOpen />
			)}
		</section>
	)
}

function TeileListe({ label, teile }: { label: string; teile: readonly Teil[] }) {
	return (
		<section data-slot="werk-inhalt">
			{/* eslint-disable-next-line jsx-a11y/heading-has-content */}
			<Tagline render={<h2 />}>{label}</Tagline>
			<ul>
				{teile.map((teil) => (
					<TeilZeile key={teil.id} teil={teil} />
				))}
			</ul>
		</section>
	)
}

function Inhaltsverzeichnis({ teile }: { teile: readonly Teil[] }) {
	if (teile.length === 1) {
		const [teil] = teile
		const hasInhalt = teil.outline.length > 0 || vermerkeOf(teil).length > 0
		return hasInhalt && <EinTeilInhalt teil={teil} />
	}
	const reihe = teile.filter(({ rolle }) => rolle !== 'anhang')
	const anhang = teile.filter(({ rolle }) => rolle === 'anhang')
	return (
		<>
			{reihe.length > 0 && <TeileListe label={t('werk.inhalt')} teile={reihe} />}
			{anhang.length > 0 && <TeileListe label={t('werk.anhangLabel')} teile={anhang} />}
		</>
	)
}

// The end of the page: the way to the Werk's place in the Werkgeschichte (Figma
// 37140:24409, issue #321). The years are only named when there are several.
function WerkgeschichteHinweis({ url, jahre }: { url: string; jahre: readonly number[] }) {
	const von = Math.min(...jahre)
	const bis = Math.max(...jahre)
	return (
		<section
			data-slot="werkgeschichte-hinweis"
			data-pagefind-ignore=""
			className="flex flex-col gap-3 text-sm"
		>
			{/* eslint-disable-next-line jsx-a11y/heading-has-content */}
			<Tagline render={<h2 />}>{t('werk.werkgeschichte')}</Tagline>
			{von !== bis && (
				<p className="text-foreground">{t('werk.werkgeschichte.zeitraum', { von, bis })}</p>
			)}
			<WerkLink href={url}>{t('werk.werkgeschichte.link')}</WerkLink>
		</section>
	)
}

// The page of a Werk (Figma page 8, section "2 · Werk" 37140:22682, issue #314):
// the head with the button that starts reading, and the table of contents over
// all its Teile. The search leaves the table out, because it repeats titles and
// headings the Teile are found by. The Werk's own body, if it has one, stands
// between the two. With a Schaubild, the way to their overview stands above the table, from
// xl on in the margin beside it (issue #373). The related Aufsätze follow the table. A Werk the Werkgeschichte names links to its place there, at
// the end and, with more than one Fassung, in the head too, as Figma draws it.
async function WerkDetail({ werk, locale, ...props }: WerkDetailProps) {
	const graph = contentGraph()
	const Body = await graph.getBody(werk.id, locale)
	const teile = graph.getTeileByWerk(werk.id).map((teil) => graph.getTeil(teil.id, locale) ?? teil)
	const begleittexte = graph
		.getAufsaetzeByWerk(werk.id)
		.map((aufsatz) => graph.getAufsatz(aufsatz.id, locale) ?? aufsatz)
	const fassungen = graph.getFassungenByWerk(werk.id)
	const uebersicht = graph.getSchaubildUebersichtByWerk(werk.id, locale)
	const werkgeschichteUrl = graph.getWerkgeschichteUrl(werk.id, locale)

	return (
		<div data-slot="werk-detail" {...props}>
			<Ortsleiste breadcrumbs={graph.getBreadcrumbs(werk.id)} showFrontPage />
			<div className="flex max-w-4xl flex-col gap-14 px-5 pt-8 pb-10 md:box-content md:px-6 md:pt-12 md:pb-24 lg:px-12 xl:px-6">
				<WerkKopf
					werk={werk}
					teile={teile}
					werkgeschichteUrl={fassungen.length > 1 ? werkgeschichteUrl : undefined}
				/>
				{werk.body.trim() !== '' && (
					<RichText>
						<Body components={bodyImageComponents(werk.id)} />
					</RichText>
				)}
				<div data-pagefind-ignore="" className="flex flex-col gap-14 xl:relative">
					{uebersicht && (
						<SchaubilderHinweis
							url={uebersicht.url}
							count={graph.getSchaubilderByWerk(werk.id).length}
							className="xl:absolute xl:top-0 xl:left-full xl:ml-14 xl:w-64"
						/>
					)}
					<Inhaltsverzeichnis teile={teile} />
				</div>
				<Begleittexte aufsaetze={begleittexte} />
				{werkgeschichteUrl && (
					<WerkgeschichteHinweis
						url={werkgeschichteUrl}
						jahre={fassungen.map(({ jahr }) => jahr)}
					/>
				)}
			</div>
		</div>
	)
}

export { WerkDetail }
