import { cn } from 'cn'
import Link from 'next/link'
import type * as React from 'react'

import { PageSection } from '@/components/layout/page-section'
import { Ortsleiste } from '@/components/navigation/ortsleiste'
import { MonoLabel } from '@/components/ui/mono-label'
import type { Person, PersonGruppe, Seite } from '@/lib/content'
import { contentGraph, sortPersonen } from '@/lib/content'
import { t } from '@/lib/dictionary'

interface MitwirkendeDetailProps extends React.ComponentProps<'div'> {
	seite: Seite
	locale?: string
}

const GRUPPEN: readonly {
	gruppe: PersonGruppe
	label: 'mitwirkende.team' | 'mitwirkende.partner'
}[] = [
	{ gruppe: 'team', label: 'mitwirkende.team' },
	{ gruppe: 'partner', label: 'mitwirkende.partner' },
]

// One credit: task and name side by side from `md` up (task right-aligned,
// baselines shared), stacked and centred below it, name first.
function Eintrag({ person }: { person: Person }) {
	return (
		<li className="flex flex-col items-center gap-1 text-center md:grid md:grid-cols-2 md:items-baseline md:gap-8 md:text-left">
			<span className="order-2 font-mono text-xs text-muted-foreground md:order-1 md:text-right">
				{person.aufgabe}
			</span>
			<Link
				href={person.url}
				className="heading-sm order-1 text-foreground hover:underline md:order-2"
			>
				{person.title}
			</Link>
		</li>
	)
}

// `/wissensstadt/mitwirkende` (Figma page 5, section D, issue #221): an Ortsleiste, a
// Seitenkopf and the end credits of everyone who worked on the project, the
// Team and the Partner, derived from the Personen documents
// (wissensstadt/mitwirkende/<slug>/), never listed by hand.
function MitwirkendeDetail({ seite, className, ...props }: MitwirkendeDetailProps) {
	const graph = contentGraph()
	const people = sortPersonen(graph.personen)

	return (
		<div data-slot="mitwirkende-detail" className={cn(className)} {...props}>
			<Ortsleiste
				breadcrumbs={graph.getBreadcrumbs(seite.id)}
				previous={graph.getPrevious(seite.id)}
				next={graph.getNext(seite.id)}
			/>
			<PageSection className="flex flex-col gap-3">
				<MonoLabel>{t('mitwirkende.eyebrow')}</MonoLabel>
				<h1 className="heading-xl text-foreground">{seite.title}</h1>
				{seite.intro && <p className="max-w-2xl text-lg text-muted-foreground">{seite.intro}</p>}
			</PageSection>
			{GRUPPEN.map(({ gruppe, label }) => {
				const group = people.filter((person) => person.gruppe === gruppe)
				if (group.length === 0) return null
				return (
					<PageSection key={gruppe} className="border-t">
						<h2 className="mb-8 text-center font-mono text-xs text-muted-foreground uppercase">
							{t(label)}
						</h2>
						<ul className="mx-auto flex max-w-3xl flex-col gap-4">
							{group.map((person) => (
								<Eintrag key={person.id} person={person} />
							))}
						</ul>
					</PageSection>
				)
			})}
		</div>
	)
}

export { MitwirkendeDetail }
