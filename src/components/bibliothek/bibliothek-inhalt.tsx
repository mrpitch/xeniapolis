import { cn } from 'cn'
import Link from 'next/link'
import type * as React from 'react'

import { PageSection } from '@/components/layout/page-section'
import { SectionTitle } from '@/components/layout/section-title'
import { Ortsleiste } from '@/components/navigation/ortsleiste'
import { Badge } from '@/components/ui/badge'
import { MonoLabel } from '@/components/ui/mono-label'
import type { NavigationLink, Seite } from '@/lib/content'
import type { DictionaryKey } from '@/lib/dictionary'
import { pluralForm, t } from '@/lib/dictionary'

import {
	type BibliothekCounts,
	type BibliothekRow,
	type BibliothekTyp,
	bibliothekTypHref,
	bibliothekTypMatches,
} from './bibliothek-typ'
import { BibliothekListenEintrag } from './listen-eintrag'

const TABS: readonly Exclude<BibliothekTyp, 'alle'>[] = ['aufsatz', 'dossier', 'mosaikBaustein']

const TAB_LABEL_KEYS: Record<Exclude<BibliothekTyp, 'alle'>, DictionaryKey> = {
	aufsatz: 'bibliothek.liste.tab.aufsatz',
	dossier: 'bibliothek.liste.tab.dossier',
	mosaikBaustein: 'bibliothek.liste.tab.mosaikBaustein',
}

const INTRO_KEYS: Record<Exclude<BibliothekTyp, 'alle'>, DictionaryKey> = {
	aufsatz: 'bibliothek.liste.intro.aufsatz',
	dossier: 'bibliothek.liste.intro.dossier',
	mosaikBaustein: 'bibliothek.liste.intro.mosaikBaustein',
}

const EINHEIT_KEYS: Record<BibliothekTyp, { one: DictionaryKey; other: DictionaryKey }> = {
	alle: { one: 'bibliothek.liste.einheit.alle.one', other: 'bibliothek.liste.einheit.alle.other' },
	aufsatz: {
		one: 'bibliothek.liste.einheit.aufsatz.one',
		other: 'bibliothek.liste.einheit.aufsatz.other',
	},
	dossier: {
		one: 'bibliothek.liste.einheit.dossier.one',
		other: 'bibliothek.liste.einheit.dossier.other',
	},
	mosaikBaustein: {
		one: 'bibliothek.liste.einheit.mosaikBaustein.one',
		other: 'bibliothek.liste.einheit.mosaikBaustein.other',
	},
}

function tabLabel(typ: Exclude<BibliothekTyp, 'alle'>): string {
	return t(TAB_LABEL_KEYS[typ])
}

function eyebrowFor(typ: BibliothekTyp, n: number): string {
	const keys = EINHEIT_KEYS[typ]
	return t('bibliothek.liste.eyebrow', {
		n,
		einheit: t(pluralForm(n) === 'one' ? keys.one : keys.other),
	})
}

function titleFor(typ: BibliothekTyp, seite: Seite): string {
	return typ === 'alle' ? seite.title : tabLabel(typ)
}

function headingFor(typ: BibliothekTyp): string {
	return typ === 'alle'
		? t('bibliothek.liste.headingAlle')
		: t('bibliothek.liste.heading', { label: tabLabel(typ) })
}

function breadcrumbsFor(
	typ: BibliothekTyp,
	seite: Seite,
	base: readonly NavigationLink[],
): readonly NavigationLink[] {
	if (typ === 'alle') return base
	return [
		...base,
		{ id: `${seite.id}/${typ}`, title: tabLabel(typ), url: bibliothekTypHref(seite.url, typ) },
	]
}

interface BibliothekTabsProps {
	typ: BibliothekTyp
	counts: BibliothekCounts
	baseUrl: string
}

// The filter row's four tabs (Figma "Filter"): plain links, not a Tabs
// widget — there is no single tabpanel to switch (every row is always in
// the DOM, see BibliothekInhalt below), only the current typ to mark, the
// same `aria-current`/`data-active` pair the header's own current area uses
// (Kartei design system, Open deviations) for the one real active state
// Figma leaves to a hover variant.
function BibliothekTabs({ typ, counts, baseUrl }: BibliothekTabsProps) {
	const tabs: { typ: BibliothekTyp; label: string }[] = [
		{ typ: 'alle', label: t('bibliothek.liste.tab.alle') },
		...TABS.map((tabTyp) => ({ typ: tabTyp, label: tabLabel(tabTyp) })),
	]

	return (
		<nav aria-label={t('bibliothek.liste.tabsLabel')} className="flex flex-wrap gap-2">
			{tabs.map((tab) => {
				const active = tab.typ === typ
				return (
					<Link
						key={tab.typ}
						href={bibliothekTypHref(baseUrl, tab.typ)}
						aria-current={active ? 'page' : undefined}
						data-active={active || undefined}
						className={cn(
							'inline-flex items-center gap-2 rounded-sm px-3 py-1.5 font-sans text-sm font-medium text-muted-foreground',
							active && 'bg-muted text-foreground shadow-sm',
						)}
					>
						{tab.label}
						<Badge variant="secondary">{counts[tab.typ]}</Badge>
					</Link>
				)
			})}
		</nav>
	)
}

interface BibliothekInhaltProps extends React.ComponentProps<'div'> {
	typ: BibliothekTyp
	seite: Seite
	breadcrumbsBase: readonly NavigationLink[]
	previous?: NavigationLink
	next?: NavigationLink
	counts: BibliothekCounts
	rows: readonly BibliothekRow[]
	alleIntro: React.ReactNode
}

// The Bibliothek-Liste's content (`/wissensstadt/bibliothek`, issue #182), a pure function
// of `typ`: the same markup renders every entry on the server regardless of
// the tab (epic #180's own decision — "every entry is rendered on the
// server") and used both as the Suspense fallback (BibliothekListe's own
// server render, `typ` fixed at "alle" since a static export has no request
// to read `?typ=` from) and, once hydrated, inside the Client Component that
// reads the real `useSearchParams()` (bibliothek-liste-client.tsx) — one
// component, not two copies of this markup. The tab hides what doesn't
// match via the `hidden` attribute, so every row stays mounted; "the
// omitted empty list" (issue #182) is the one case the rows themselves
// disappear, when there are none at all.
function BibliothekInhalt({
	typ,
	seite,
	breadcrumbsBase,
	previous,
	next,
	counts,
	rows,
	alleIntro,
	className,
	...props
}: BibliothekInhaltProps) {
	return (
		<div data-slot="bibliothek-inhalt" className={cn(className)} {...props}>
			<Ortsleiste
				breadcrumbs={breadcrumbsFor(typ, seite, breadcrumbsBase)}
				previous={previous}
				next={next}
			/>
			<PageSection data-slot="bibliothek-liste-section" className="flex flex-col gap-10">
				<div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
					<div className="flex flex-col gap-3">
						<MonoLabel>{eyebrowFor(typ, counts[typ])}</MonoLabel>
						<h1 className="heading-xl text-foreground">{titleFor(typ, seite)}</h1>
					</div>
					<div className="text-lg text-muted-foreground lg:max-w-md">
						{typ === 'alle' ? alleIntro : <p>{t(INTRO_KEYS[typ])}</p>}
					</div>
				</div>
				<BibliothekTabs typ={typ} counts={counts} baseUrl={seite.url} />
				<div className="flex flex-col gap-6">
					<div className="flex flex-wrap items-baseline justify-between gap-4">
						<SectionTitle tagline={headingFor(typ)} />
						<span className="font-mono text-xs text-muted-foreground">
							{t('bibliothek.liste.sortierung')}
						</span>
					</div>
					{rows.length > 0 && (
						<ul>
							{rows.map((row) => (
								<BibliothekListenEintrag
									key={row.id}
									hidden={!bibliothekTypMatches(typ, row.kind)}
									nummer={row.nummer}
									badge={row.badge}
									meta={row.meta}
									title={row.title}
									text={row.text}
									umfang={row.umfang}
									werk={row.werk}
									action={row.action}
								/>
							))}
						</ul>
					)}
				</div>
			</PageSection>
		</div>
	)
}

export { BibliothekInhalt }
