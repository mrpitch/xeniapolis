import { ContentValidationError } from './errors'
import type { Loaded } from './loader'
import { WERKGESCHICHTE_ID } from './locations'
import { resolveReference } from './references'
import type { Fassung, Visibility, Werk } from './types'
import { ownSlug } from './urls'

const FASSUNGEN_FIELD = 'fassungen'

function validateFassungen(
	seite: Loaded<'seite'>,
	werke: readonly Loaded<'werk'>[],
	isVisible: Visibility,
): void {
	const fassungen = seite.fassungen ?? []
	for (const werkId of new Set(fassungen.map((fassung) => fassung.werkId))) {
		resolveReference(seite, FASSUNGEN_FIELD, werkId, werke, isVisible)
		const current = fassungen.filter((fassung) => fassung.werkId === werkId && fassung.aktuell)
		if (current.length !== 1) {
			throw new ContentValidationError(
				seite.file,
				FASSUNGEN_FIELD,
				`needs exactly one Fassung with "aktuell: true" for ${werkId}, found ${current.length}`,
			)
		}
	}
}

// The timeline of the Werkgeschichte (ADR-0008, issue #321), empty without one:
// every Fassung by date, a less precise date before the days it covers. Fassungen
// of the same date keep the order they are written in.
export function resolveFassungen(
	seiten: readonly Loaded<'seite'>[],
	loadedWerke: readonly Loaded<'werk'>[],
	werke: readonly Werk[],
	isVisible: Visibility,
): Fassung[] {
	for (const seite of seiten) {
		if (seite.fassungen && seite.id !== WERKGESCHICHTE_ID) {
			throw new ContentValidationError(
				seite.file,
				FASSUNGEN_FIELD,
				'only the Werkgeschichte lists the Fassungen of the Werke',
			)
		}
	}
	const seite = seiten.find(({ id }) => id === WERKGESCHICHTE_ID)
	if (!seite) return []
	validateFassungen(seite, loadedWerke, isVisible)
	if (!isVisible(seite)) return []

	const werkById = new Map(werke.map((werk) => [werk.id, werk]))
	const placed = new Set<string>()
	return [...(seite.fassungen ?? [])]
		.sort((a, b) => (a.datum === b.datum ? 0 : a.datum < b.datum ? -1 : 1))
		.flatMap(({ werkId, ...fassung }) => {
			const werk = werkById.get(werkId)
			if (!werk) return []
			const anchor = placed.has(werkId) ? undefined : ownSlug(werkId)
			placed.add(werkId)
			return [{ ...fassung, werk, jahr: Number(fassung.datum.slice(0, 4)), anchor }]
		})
}

// The anchors on the page of the Werkgeschichte: one per Werk it names.
export function listWerkAnchors(seite: Loaded<'seite'> | undefined): string[] {
	return [...new Set((seite?.fassungen ?? []).map(({ werkId }) => ownSlug(werkId)))]
}
