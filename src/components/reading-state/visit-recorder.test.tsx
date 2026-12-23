import { describe, expect, it, vi } from 'vitest'

import { createFakeStorage, createThrowingStorage, isGelesen } from '@/lib/reading-state'

// useEffect never runs under renderToStaticMarkup (no DOM, no commit phase;
// testing-conventions.md's own precedent, e.g. mobile-header.test.tsx, never
// mounts either), so this runs it synchronously instead of mounting, to
// exercise VisitRecorder's one job: calling recordVisit after mount.
vi.mock('react', async (importOriginal) => ({
	...(await importOriginal<typeof import('react')>()),
	useEffect: (effect: () => void) => effect(),
}))

const { VisitRecorder } = await import('./visit-recorder')

describe('VisitRecorder', () => {
	it('records exactly one visit for the page after mount, and renders nothing', () => {
		const storage = createFakeStorage()
		vi.stubGlobal('window', { localStorage: storage })

		const result = VisitRecorder({ pageId: 'wissensstadt/stadt/annaeherung' })

		expect(result).toBeNull()
		expect(isGelesen(storage, 'wissensstadt/stadt/annaeherung')).toBe(true)
		expect(isGelesen(storage, 'wissensstadt/stadt/zentrum')).toBe(false)
	})

	it('renders nothing and never throws when storage is blocked', () => {
		vi.stubGlobal('window', { localStorage: createThrowingStorage() })

		let result: unknown
		expect(() => {
			result = VisitRecorder({ pageId: 'wissensstadt/stadt/annaeherung' })
		}).not.toThrow()
		expect(result).toBeNull()
	})
})
