import Link from 'next/link'
import * as React from 'react'

import { Ortsleiste } from '@/components/navigation/ortsleiste'
import { Tagline } from '@/components/pro-blocks/landing-page/tagline'
import { buttonVariants } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import { MonoLabel } from '@/components/ui/mono-label'
import { RichText } from '@/components/ui/rich-text'
import { Gliederung } from '@/components/werk/gliederung'
import { TeilVermerke } from '@/components/werk/teil-vermerke'
import { TeilZeile } from '@/components/werk/teil-zeile'
import { formatEyebrow, formatStand } from '@/components/werk/umfang'
import { vermerkeOf } from '@/components/werk/vermerke-of'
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

function WerkKopf({ werk, teile }: { werk: Werk; teile: readonly Teil[] }) {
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
			<p className="font-mono text-xs text-muted-foreground">{formatStand(werk.stand, teile)}</p>
			<Link
				href={teile[0].url}
				className={buttonVariants({
					className: 'h-11 self-start motion-reduce:transition-none md:h-8',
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

// The page of a Werk (Figma page 8, section "2 · Werk" 37140:22682, issue #314):
// the head with the button that starts reading, and the table of contents over
// all its Teile. The search leaves the table out, because it repeats titles and
// headings the Teile are found by. The Werk's own body, if it has one, stands
// between the two.
async function WerkDetail({ werk, locale, ...props }: WerkDetailProps) {
	const graph = contentGraph()
	const Body = await graph.getBody(werk.id, locale)
	const teile = graph.getTeileByWerk(werk.id).map((teil) => graph.getTeil(teil.id, locale) ?? teil)

	return (
		<div data-slot="werk-detail" {...props}>
			<Ortsleiste breadcrumbs={graph.getBreadcrumbs(werk.id)} showFrontPage />
			<div className="flex max-w-4xl flex-col gap-14 px-5 py-10 md:box-content md:px-6 lg:px-12 lg:py-14 xl:px-6">
				<WerkKopf werk={werk} teile={teile} />
				{werk.body.trim() !== '' && (
					<RichText>
						<Body components={bodyImageComponents(werk.id)} />
					</RichText>
				)}
				<div data-pagefind-ignore="" className="flex flex-col gap-14">
					<Inhaltsverzeichnis teile={teile} />
				</div>
			</div>
		</div>
	)
}

export { WerkDetail }
