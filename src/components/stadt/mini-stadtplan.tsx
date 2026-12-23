import { cn } from 'cn'
import type * as React from 'react'

import type { Viertel, Zentrum } from '@/lib/content'

import { PlanFeld } from './plan-feld'
import { ortIsViertel, stadtplanOrdnung } from './stadtplan-ordnung'
import { ViertelFeld } from './viertel-feld'

interface MiniStadtplanProps extends React.ComponentProps<'div'> {
	// The 8 Viertel, in `wissensstadt/stadt/meta.json` number order (ADR-0003), the same
	// shape Stadtplan takes.
	viertel: readonly Viertel[]
	zentrum: Zentrum | undefined
	// The Viertel or the Zentrum whose page this Mini-Stadtplan sits on
	// (issues #96, #98): its Plan-Feld is "aktuell", every other one "offen"
	// or "gelesen" (issue #197) once hydrated.
	aktuellId: string
}

function zentrumFeld(zentrum: Zentrum, aktuellId: string) {
	return (
		<PlanFeld key={zentrum.id} nummer="0" status={zentrum.id === aktuellId ? 'aktuell' : 'offen'} />
	)
}

// Xenia / Stadt / Mini-Stadtplan (Figma 36585:8630): the same 3×3 reading
// order as the full Stadtplan (clockwise from Viertel 01, the Zentrum in the
// middle — 1 2 3 / 8 Z 4 / 7 6 5), redrawn as three fixed rows of 26px
// Plan-Felder instead of a responsive grid of tiles — a decorative echo of
// "where this place sits in the city", not a second way to navigate it, so
// it's hidden from assistive tech; the Items beside it carry the real links.
// Stays a Server Component: a Viertel's gelesen status is the only part of
// this grid that needs the browser's stored visits, so that's the one piece
// marked 'use client' (./viertel-feld.tsx), not this whole tree.
function MiniStadtplan({ viertel, zentrum, aktuellId, className, ...props }: MiniStadtplanProps) {
	const felder = stadtplanOrdnung(viertel, zentrum).map(
		(ort) =>
			ort &&
			(ortIsViertel(ort) ? (
				<ViertelFeld key={ort.id} viertel={ort} aktuellId={aktuellId} />
			) : (
				zentrumFeld(ort, aktuellId)
			)),
	)

	const reihen = [
		{ key: 'oben', felder: felder.slice(0, 3) },
		{ key: 'mitte', felder: felder.slice(3, 6) },
		{ key: 'unten', felder: felder.slice(6, 9) },
	]

	return (
		<div
			data-slot="mini-stadtplan"
			aria-hidden="true"
			className={cn('flex flex-col gap-0.5', className)}
			{...props}
		>
			{reihen.map((reihe) => (
				<div key={reihe.key} className="flex gap-0.5">
					{reihe.felder}
				</div>
			))}
		</div>
	)
}

export { MiniStadtplan }
