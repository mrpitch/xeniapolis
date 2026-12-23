import type * as React from 'react'

import { InhaltsseiteLayout } from '@/components/navigation/inhaltsseite-layout'
import { Ortsleiste } from '@/components/navigation/ortsleiste'
import { RichText } from '@/components/ui/rich-text'
import type { NavigationLink, Person } from '@/lib/content'
import { contentGraph, sortPersonen } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { bodyImageComponents } from '@/mdx-components'

interface PersonDetailProps extends React.ComponentProps<'div'> {
	person: Person
	locale?: string
}

function toNavigationLink(person: Person): NavigationLink {
	return { id: person.id, url: person.url, title: person.title }
}

// A Person's own page (`/wissensstadt/mitwirkende/<slug>`): Seitenkopf with the task as
// its lead, the biography as body, and the Ortsleiste walking the credits
// page's own order (sortPersonen) — shared between its dedicated German
// route (src/app/(site)/wissensstadt/mitwirkende/[slug]/page.tsx) and the catch-all route's
// prefixed, localized rendering (issue #36).
async function PersonDetail({ person, locale, ...props }: PersonDetailProps) {
	const graph = contentGraph()
	const Body = await graph.getBody(person.id, locale)

	const personen = sortPersonen(graph.personen)
	const index = personen.findIndex((candidate) => candidate.id === person.id)
	const previous = index > 0 ? personen[index - 1] : undefined
	const next = index !== -1 && index < personen.length - 1 ? personen[index + 1] : undefined

	return (
		<div data-slot="person-detail" {...props}>
			<Ortsleiste
				breadcrumbs={graph.getBreadcrumbs(person.id)}
				previous={previous && toNavigationLink(previous)}
				next={next && toNavigationLink(next)}
			/>
			<InhaltsseiteLayout
				eyebrow={t(person.gruppe === 'partner' ? 'person.eyebrow.partner' : 'person.eyebrow.team')}
				title={person.title}
				lead={person.aufgabe}
			>
				<RichText>
					<Body components={bodyImageComponents(person.id)} />
				</RichText>
			</InhaltsseiteLayout>
		</div>
	)
}

export { PersonDetail }
