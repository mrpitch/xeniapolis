import { STORAGE_KEY, VERSION, VERSION_BEFORE_STRAENGE } from './store'

// The Wissensstadt's own folder and those of the two areas whose pages can
// give a Lesezeichen.
interface FirstPaintAreas {
	readonly start: string
	readonly rundgaenge: string
	readonly leitthema: string
}

// Runs as a blocking inline script in the root layout's <head> (issue #195):
// sets data-returning on <html> before first paint when a stored visit could
// give T01 Wiederkehr content, so CSS alone can show Erstbesuch or Wiederkehr
// with no client render and no flash. Ships as literal <script> text, not a
// module import, so it is serialised with Function.prototype.toString
// (next-themes does the same for its own no-flash script) rather than written
// out by hand — it must stay self-contained, since toString() captures only its
// own source, never this module's closure. That also means it can't call
// store.ts's isStoredState/isVisitTime, so it mirrors their checks (version
// match, a visit time between the epoch and now) by hand; keep the two in sync
// if the stored shape ever changes. The one difference is the older version
// below, which only this script accepts.
//
// It can't import the content graph either, so "a visit that gives Wiederkehr
// content" is decided from the page id's shape alone: a Rundgang Station is two
// levels below the Rundgänge's folder, a Themen-Weg Kapitel one level below the
// Leitthema's (an Abschnitt, a Viertel and a Themen-Ort give none). The caller
// passes the folders in, from the graph's `areaIds`. So a removed page's ID still
// sets data-returning; the components, which know the documents, show Erstbesuch.
//
// An entry of the version before the Stränge (issue #302) is rewritten first,
// once: its IDs get the Wissensstadt's folder in front, which is where every
// page that recorded a visit then went. It happens here because this runs on
// every page before anything else reads the entry.
function migrateAndApplyStoredVisits(
	key: string,
	version: number,
	versionBeforeStraenge: number,
	{ start, rundgaenge, leitthema }: FirstPaintAreas,
): void {
	try {
		const raw = localStorage.getItem(key)
		if (!raw) return

		const parsed: unknown = JSON.parse(raw)
		if (typeof parsed !== 'object' || parsed === null) return

		const { version: storedVersion, visits: storedVisits } = parsed as Record<string, unknown>
		if (storedVersion !== version && storedVersion !== versionBeforeStraenge) return
		if (typeof storedVisits !== 'object' || storedVisits === null) return

		let visits = Object.entries(storedVisits)
		if (storedVersion === versionBeforeStraenge) {
			visits = visits.map(([id, time]) => [`${start}/${id}`, time])
			localStorage.setItem(key, JSON.stringify({ version, visits: Object.fromEntries(visits) }))
		}

		const station = new RegExp(`^${rundgaenge}/[^/]+/[^/]+$`)
		const kapitel = new RegExp(`^${leitthema}/[^/]+$`)
		const hasLesezeichen = visits.some(
			([id, time]) =>
				typeof time === 'number' &&
				time >= 0 &&
				time <= Date.now() &&
				(station.test(id) || kapitel.test(id)),
		)
		if (!hasLesezeichen) return

		document.documentElement.setAttribute('data-returning', '')
	} catch {
		// Storage may be blocked (e.g. private browsing); leave Erstbesuch.
	}
}

// The <script>'s literal text: the source of migrateAndApplyStoredVisits, called
// immediately with the reading-state module's own key and versions, not a
// copy of them, and the folders.
export function firstPaintScript({ start, rundgaenge, leitthema }: FirstPaintAreas): string {
	const areas: FirstPaintAreas = { start, rundgaenge, leitthema }
	const args = [STORAGE_KEY, VERSION, VERSION_BEFORE_STRAENGE, areas].map((arg) =>
		JSON.stringify(arg),
	)
	return `(${migrateAndApplyStoredVisits.toString()})(${args.join(', ')})`
}
