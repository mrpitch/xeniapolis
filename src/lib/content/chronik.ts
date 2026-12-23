import { t } from '@/lib/dictionary'

import type { Loaded } from './loader'
import { shortTitleOrTitle } from './presentation'
import { resolveReference } from './references'
import type { ChronikEintrag, ChronikTimelineItem, Dossier, Ereignis, Visibility } from './types'

const EINTRAEGE_FIELD = 'eintraege'

// Validates every Seite's optional `eintraege` (issue #190): each entry's
// `dossierId`, when set, is checked against the actual Dossier, Drafts
// included, the same generic resolver a frontmatter reference field uses — a
// published Seite naming a missing or Draft Dossier fails. The schema can't
// single out the Chronik Seite by its frontmatter alone (content-layer.md),
// so this checks whichever Seite sets the field, like every such check here.
export function validateChronikEintraege(
	seiten: readonly Loaded<'seite'>[],
	dossiers: readonly Loaded<'dossier'>[],
	isVisible: Visibility,
): void {
	for (const seite of seiten) {
		for (const eintrag of seite.eintraege ?? []) {
			if (eintrag.dossierId !== undefined) {
				resolveReference(seite, EINTRAEGE_FIELD, eintrag.dossierId, dossiers, isVisible)
			}
		}
	}
}

// The Chronik's merged timeline (issue #190, rendered by issue #187's
// Zeitleisten-Eintrag): every Ereignis and every Chronik-Eintrag of the
// Chronik Seite's own `eintraege`, together in `jahr` order. An Ereignis's
// `typ` (always "Ausstellung" today), `zeitraum` + `ort` and `description`
// fill the item's Badge, meta line and text; its own title is its label, the
// same way the Ortsleiste's siblings use it; its button always opens its own
// page. A Chronik-Eintrag's `typ`, `meta`, `titel` and `text` fill the item
// directly; its button opens the Dossier its own `dossierId` names, only
// when one is set and resolves (`validateChronikEintraege` above already
// rejects a Draft or missing target before this runs). Ties keep an Ereignis
// before an Eintrag, the order the two lists already come in.
export function buildChronikTimeline(
	ereignisse: readonly Ereignis[],
	eintraege: readonly ChronikEintrag[],
	dossiers: readonly Dossier[],
): ChronikTimelineItem[] {
	const dossierById = new Map(dossiers.map((dossier) => [dossier.id, dossier]))
	const items: ChronikTimelineItem[] = [
		...ereignisse.map((ereignis) => ({
			jahr: ereignis.jahr,
			typ: ereignis.typ,
			meta: t('chronik.timeline.ereignisMeta', { zeitraum: ereignis.zeitraum, ort: ereignis.ort }),
			title: shortTitleOrTitle(ereignis),
			text: ereignis.description,
			action: { kind: 'ereignis' as const, href: ereignis.url },
		})),
		...eintraege.map((eintrag) => {
			const dossier = eintrag.dossierId ? dossierById.get(eintrag.dossierId) : undefined
			return {
				jahr: eintrag.jahr,
				typ: eintrag.typ,
				meta: eintrag.meta,
				title: eintrag.titel,
				text: eintrag.text,
				action: dossier ? { kind: 'dossier' as const, href: dossier.url } : undefined,
			}
		}),
	]
	return items.sort((a, b) => a.jahr - b.jahr)
}
