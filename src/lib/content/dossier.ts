import { t } from '@/lib/dictionary'

import type { Loaded } from './loader'
import type { Meta } from './order'
import { reconcileOrder } from './order'
import { resolveReference } from './references'
import type { Dossier, DossierEintrag, Visibility } from './types'
import { bibliothekUrl } from './urls'

const EREIGNIS_ID_FIELD = 'ereignisId'
const VIERTEL_ID_FIELD = 'viertelId'

// A Dossier's Umfang line (issue #190, the epic's Implementation
// Decisions): its resolved, published Dossier-Einträge (issue #230) counted
// by their own `typ`, in the order each `typ` first appears ("6
// Originalseiten · 2 Presseartikel"), with the total of every entry's
// optional `minuten` appended as the Dauer ("ca. 20 Min.") when at least one
// entry sets it. Computed here, never written in frontmatter.
function computeUmfang(inhalt: readonly DossierEintrag[]): string {
	const counts: { typ: string; anzahl: number }[] = []
	for (const eintrag of inhalt) {
		const existing = counts.find((count) => count.typ === eintrag.typ)
		if (existing) existing.anzahl += 1
		else counts.push({ typ: eintrag.typ, anzahl: 1 })
	}
	const teile = counts.map((count) =>
		t('dossier.umfang.anzahl', { anzahl: count.anzahl, typ: count.typ }),
	)
	const minutenGesamt = inhalt.reduce((sum, eintrag) => sum + (eintrag.minuten ?? 0), 0)
	if (minutenGesamt > 0) teile.push(t('dossier.umfang.dauer', { minuten: minutenGesamt }))
	return teile.length === 0
		? ''
		: teile.reduce((links, rechts) => t('dossier.umfang.join', { links, rechts }))
}

// Orders every Dossier and resolves its optional `ereignisId` and
// `viertelId` (issue #190, ADR-0005), each checked against the actual
// Ereignis and Viertel the same way a single reference field is — a missing
// or Draft target fails the build. `meta`, when editors set a
// wissensstadt/bibliothek/dossiers/meta.json, reconciles the order strictly (Drafts
// included) the same way the Viertel order does; `undefined` keeps the
// loader's own read order instead (issue #184: Dossier content is small and
// curated enough that this one order file is optional, unlike the
// Viertel's). The graph still needs each Dossier's own shell (id, draft)
// before its Dossier-Einträge can be ordered (dossier-eintrag.ts), so this
// stops short of the final `Dossier` shape — summarizeDossier below
// finishes it, the same split rundgang.ts's orderRundgaenge/summarizeRundgang
// make for Rundgang/Station.
export function orderDossiers(
	meta: Meta | undefined,
	documents: readonly Loaded<'dossier'>[],
	ereignisse: readonly Loaded<'ereignis'>[],
	viertel: readonly Loaded<'viertel'>[],
	isVisible: Visibility,
): readonly Loaded<'dossier'>[] {
	const ordered = meta ? reconcileOrder(meta, documents, 'Dossier') : documents
	for (const document of ordered) {
		if (document.ereignisId !== undefined) {
			resolveReference(document, EREIGNIS_ID_FIELD, document.ereignisId, ereignisse, isVisible)
		}
		if (document.viertelId !== undefined) {
			resolveReference(document, VIERTEL_ID_FIELD, document.viertelId, viertel, isVisible)
		}
	}
	return ordered
}

// Finishes one Dossier once its Dossier-Einträge are resolved (graph.ts's
// loop, the same split rundgang.ts's summarizeRundgang makes for a Rundgang
// and its Stationen): `inhalt` is their published list, `umfang` computed
// from it — neither ever written in frontmatter. `number` is the 1-based
// position among the published Dossiers that remain after Drafts are left
// out, assigned by the caller the same way summarizeRundgang's is.
export function summarizeDossier(
	{ file: _file, ...document }: Loaded<'dossier'>,
	inhalt: readonly DossierEintrag[],
	number: number,
): Dossier {
	return {
		...document,
		url: bibliothekUrl(document.id),
		inhalt,
		umfang: computeUmfang(inhalt),
		number,
	}
}
