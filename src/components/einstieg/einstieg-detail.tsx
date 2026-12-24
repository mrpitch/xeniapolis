import { cn } from 'cn'
import type * as React from 'react'

import { bibliothekTypHref } from '@/components/bibliothek/bibliothek-typ'
import { PageSection } from '@/components/layout/page-section'
import { Ortsleiste } from '@/components/navigation/ortsleiste'
import { Tagline } from '@/components/pro-blocks/landing-page/tagline'
import { MonoLabel } from '@/components/ui/mono-label'
import { RichText } from '@/components/ui/rich-text'
import { WerkLink } from '@/components/werk/werk-link'
import { WerkZeile } from '@/components/werk/werk-zeile'
import type { Person, Seite } from '@/lib/content'
import { contentGraph } from '@/lib/content'
import { pluralForm, t } from '@/lib/dictionary'
import { bodyImageComponents } from '@/mdx-components'

interface EinstiegDetailProps extends React.ComponentProps<'div'> {
	seite: Seite
	locale?: string
}

// "Helmut Volkmann · 4 Werke"
function formatEyebrow(person: Person | undefined, count: number): string {
	const werke = t(`einstieg.eyebrow.${pluralForm(count)}`, { n: count })
	return person ? t('einstieg.eyebrow.mitPerson', { person: person.title, werke }) : werke
}

interface NotizProps extends React.ComponentProps<'section'> {
	heading: string
	text: string
	link: { label: string; href: string }
}

// One of the two notes at the end: heading, sentence and link.
function Notiz({ heading, text, link, className, ...props }: NotizProps) {
	return (
		<section
			data-slot="einstieg-notiz"
			className={cn('flex flex-col gap-3 text-sm', className)}
			{...props}
		>
			{/* eslint-disable-next-line jsx-a11y/heading-has-content */}
			<Tagline render={<h2 />}>{heading}</Tagline>
			<p className="text-foreground">{text}</p>
			<WerkLink href={link.href}>{link.label}</WerkLink>
		</section>
	)
}

// `/atelier-fuer-innovationen` (Figma page 8, section "1 · Einstieg"
// 37140:19427, issue #313): every Werk in the order of its file, then a note on
// the person who wrote them and one on the Aufsätze related to the Werke, which
// stand in the Bibliothek (issue #322). Without such an Aufsatz the second is left out. The search leaves the list out, because the Werke
// are found by their own pages. The Seite's own body, if it has one, stands above.
async function EinstiegDetail({ seite, locale, ...props }: EinstiegDetailProps) {
	const graph = contentGraph()
	const Body = await graph.getBody(seite.id, locale)
	const werke = graph.werke.map((werk) => ({
		werk: graph.getWerk(werk.id, locale) ?? werk,
		teile: graph.getTeileByWerk(werk.id).map((teil) => graph.getTeil(teil.id, locale) ?? teil),
	}))
	const person = seite.zurPerson && graph.getPerson(seite.zurPerson.personId, locale)
	const hasBegleittexte = graph.aufsaetze.some(({ werkId }) => werkId !== undefined)
	const bibliothek = hasBegleittexte ? graph.getSeite(graph.areaIds.bibliothek, locale) : undefined

	return (
		<div data-slot="einstieg-detail" {...props}>
			<Ortsleiste breadcrumbs={graph.getBreadcrumbs(seite.id)} showFrontPage />
			<PageSection className="flex flex-col gap-14 pt-8 pb-10 md:pt-12 md:pb-24">
				<div data-slot="einstieg-kopf" className="flex max-w-152 flex-col gap-6">
					<MonoLabel>{formatEyebrow(person, werke.length)}</MonoLabel>
					<div className="flex flex-col gap-5 md:gap-6">
						{/* The 60px of .heading-xl, but 36px on mobile, where that class has 48px (Figma 37140:21948). */}
						<h1 className="font-heading text-4xl leading-tight tracking-tight text-pretty text-foreground md:text-6xl md:leading-none">
							{seite.title}
						</h1>
						{seite.intro && (
							<p className="text-lg leading-relaxed text-muted-foreground">{seite.intro}</p>
						)}
					</div>
				</div>
				{seite.body.trim() !== '' && (
					<RichText>
						<Body components={bodyImageComponents(seite.id)} />
					</RichText>
				)}
				{werke.length > 0 && (
					<section data-slot="werke" data-pagefind-ignore="">
						{/* eslint-disable-next-line jsx-a11y/heading-has-content */}
						<Tagline render={<h2 />}>{t('einstieg.werke')}</Tagline>
						<ol>
							{werke.map(({ werk, teile }, index) => (
								<WerkZeile
									key={werk.id}
									werk={werk}
									teile={teile}
									number={index + 1}
									isHighlighted={index === 0}
								/>
							))}
						</ol>
					</section>
				)}
				{(person || bibliothek) && (
					<div className="grid gap-10 md:grid-cols-2 md:gap-14">
						{person && seite.zurPerson && (
							<Notiz
								data-slot="zur-person"
								heading={t('einstieg.zurPerson')}
								text={seite.zurPerson.text}
								link={{
									label: t('einstieg.zurPerson.link', { person: person.title }),
									href: person.url,
								}}
							/>
						)}
						{bibliothek && (
							<Notiz
								data-slot="weitere-texte"
								data-pagefind-ignore=""
								heading={t('einstieg.weitereTexte')}
								text={t('einstieg.weitereTexte.text')}
								link={{
									label: t('einstieg.weitereTexte.link'),
									href: bibliothekTypHref(bibliothek.url, 'aufsatz'),
								}}
							/>
						)}
					</div>
				)}
			</PageSection>
		</div>
	)
}

export { EinstiegDetail }
