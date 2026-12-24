import type * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { InhaltsseiteLayout } from './inhaltsseite-layout'

function render(props: Partial<React.ComponentProps<typeof InhaltsseiteLayout>> = {}) {
	return renderToStaticMarkup(
		<InhaltsseiteLayout
			eyebrow="DOSSIER 01 · AUSSTELLUNG · 8.–15. MÄRZ 1995"
			title="Xenia auf der CeBIT ’95"
			leftRailLabel="Alle Dossiers · 4"
			leftRail={<p>Liste</p>}
			{...props}
		>
			<p>Hauptinhalt</p>
		</InhaltsseiteLayout>,
	)
}

function layoutClassName(html: string) {
	return /<div data-slot="inhaltsseite-layout"[^>]*class="([^"]*)"/.exec(html)?.[1]
}

function rightRailClassName(html: string) {
	return /<aside data-slot="inhaltsseite-right-rail"[^>]*class="([^"]*)"/.exec(html)?.[1]
}

describe('InhaltsseiteLayout', () => {
	// A title of one long word is wider than a phone.
	it('lets the title hyphenate', () => {
		expect(render({ title: 'Informationsgesellschaft' })).toMatch(/<h1 class="[^"]*hyphens-auto/)
	})

	it('sets the title in the size the page asks for, 60px without one', () => {
		expect(render()).toContain('<h1 class="heading-xl ')
		expect(render({ titleSize: 'lg' })).toContain('<h1 class="heading-lg ')
	})

	it('shows the eyebrow, title and the main column (epic #180, template B)', () => {
		const html = render()

		expect(html).toContain('data-slot="inhaltsseite-layout"')
		expect(html).toContain('DOSSIER 01 · AUSSTELLUNG · 8.–15. MÄRZ 1995')
		expect(html).toMatch(/<h1[^>]*>Xenia auf der CeBIT ’95<\/h1>/)
		expect(html).toContain('Hauptinhalt')
	})

	it('shows the left rail label both as the mobile disclosure and the lg+ heading', () => {
		const html = render()

		expect(html).toContain('<details')
		expect(html).toContain('<summary')
		expect(html.match(/Alle Dossiers · 4/g)).toHaveLength(2)
		expect(html).toContain('Liste')
	})

	it('leaves out the Lead and meta row when unset, with no gap left behind', () => {
		const html = render()

		expect(html).not.toContain('data-slot="lead"')
		expect(html).not.toContain('data-slot="inhaltsseite-right-rail"')
	})

	it('drops the right rail grid track at xl when rightRail is unset, so no gap is reserved for it', () => {
		const className = layoutClassName(render())

		expect(className).toContain('xl:grid-cols-[240px_minmax(0,1fr)]')
		expect(className).not.toContain('xl:grid-cols-[240px_minmax(0,1fr)_240px]')
	})

	it('reserves the third xl grid track only once a right rail is set', () => {
		const className = layoutClassName(
			render({ rightRailLabel: 'Zum Dossier', rightRail: <p>Verwandte Orte</p> }),
		)

		expect(className).toContain('xl:grid-cols-[240px_minmax(0,1fr)_240px]')
	})

	it('drops the left rail entirely, with no reserved track, when it is unset (issue #183: an Aufsatz with no H2)', () => {
		const html = render({ leftRailLabel: undefined, leftRail: undefined })
		const className = layoutClassName(html)

		expect(html).not.toContain('<details')
		expect(html).not.toContain('data-slot="inhaltsseite-left-rail"')
		expect(html).not.toContain('Alle Dossiers · 4')
		expect(className).toContain('lg:grid-cols-[minmax(0,1fr)]')
		expect(className).toContain('xl:grid-cols-[minmax(0,1fr)]')
	})

	it('still reserves the right rail its own xl track, and drops its lg:col-start-2 override, with no left rail', () => {
		const html = render({
			leftRailLabel: undefined,
			leftRail: undefined,
			rightRailLabel: 'Zum Aufsatz',
			rightRail: <p>Verwandte Orte</p>,
		})

		expect(layoutClassName(html)).toContain('lg:grid-cols-[minmax(0,1fr)]')
		expect(layoutClassName(html)).toContain('xl:grid-cols-[minmax(0,1fr)_240px]')
		expect(rightRailClassName(html)).not.toContain('lg:col-start-2')
		expect(rightRailClassName(html)).toContain('xl:col-start-2')
	})

	it('shows the Lead and meta row when set', () => {
		const html = render({ lead: 'Ein Untertitel.', meta: <span>Meta-Zeile</span> })

		expect(html).toContain('data-slot="lead"')
		expect(html).toContain('Ein Untertitel.')
		expect(html).toContain('Meta-Zeile')
	})

	it('shows the right rail with its label only when both are set, never a half-empty rail', () => {
		const html = render({
			rightRailLabel: 'Zum Dossier',
			rightRail: <p>Verwandte Orte</p>,
		})

		expect(html).toContain('data-slot="inhaltsseite-right-rail"')
		expect(html).toContain('Zum Dossier')
		expect(html).toContain('Verwandte Orte')
	})
})
