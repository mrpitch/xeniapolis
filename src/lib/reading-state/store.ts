import type { ReadingStorage } from './types'

// One key, versioned (issue #193): a stored entry with an unknown version is
// discarded. Bump VERSION if the stored shape or the page IDs in it ever
// change. Exported so the first-paint script (issue #195) reads through these
// instead of copying them.
export const STORAGE_KEY = 'xenia:reading-state'
export const VERSION = 2

// Entries of this version hold IDs without a Strang (issue #302). The
// first-paint script rewrites them to VERSION before any module reads them.
export const VERSION_BEFORE_STRAENGE = 1

interface StoredState {
	readonly version: number
	readonly visits: Readonly<Record<string, number>>
}

// The first-paint script (first-paint.ts, issue #195) mirrors this shape
// check by hand, since it can't import it — keep the two in sync. It alone
// also accepts VERSION_BEFORE_STRAENGE, to rewrite such an entry.
function isStoredState(value: unknown): value is StoredState {
	if (typeof value !== 'object' || value === null) return false
	const candidate = value as Partial<StoredState>
	return (
		candidate.version === VERSION &&
		typeof candidate.visits === 'object' &&
		candidate.visits !== null
	)
}

// A time a visit can have: a number between the epoch and now. One in the future
// would stay the newest visit and hold the Lesezeichen in place until then.
// Mirrored by hand in the first-paint script, like isStoredState.
function isVisitTime(value: unknown): value is number {
	return typeof value === 'number' && value >= 0 && value <= Date.now()
}

// Reads every recorded visit (page ID to the time it was opened, in epoch
// milliseconds). Missing, empty, unparsable, wrong-version or blocked
// storage all read as the same thing: no visits — the read never throws,
// since a reading page can't let a storage problem break rendering. A visit
// with a broken time is left out. An ID no document has stays in: only a caller
// with the documents can tell, and each asks for its own pages' IDs.
export function readVisits(storage: ReadingStorage): ReadonlyMap<string, number> {
	try {
		const raw = storage.getItem(STORAGE_KEY)
		if (!raw) return new Map()

		const parsed: unknown = JSON.parse(raw)
		if (!isStoredState(parsed)) return new Map()

		return new Map(
			Object.entries(parsed.visits).filter((entry): entry is [string, number] =>
				isVisitTime(entry[1]),
			),
		)
	} catch {
		return new Map()
	}
}

// Writes every recorded visit back under the one versioned key. Best-effort:
// a blocked or full storage fails the write silently rather than throwing
// into whatever reader action triggered it.
export function writeVisits(storage: ReadingStorage, visits: ReadonlyMap<string, number>): void {
	try {
		const state: StoredState = { version: VERSION, visits: Object.fromEntries(visits) }
		storage.setItem(STORAGE_KEY, JSON.stringify(state))
	} catch {
		// Storage may be blocked (e.g. private browsing) or full; nothing to do.
	}
}
