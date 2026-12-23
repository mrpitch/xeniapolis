import { describe, expect, it, vi } from 'vitest'

import { createFakeStorage, createThrowingStorage } from './fake-storage'
import { STORAGE_KEY, VERSION } from './store'
import { isGelesen, recordVisit, visitedAt } from './visits'

describe('recordVisit and isGelesen', () => {
	it('is not gelesen before any visit', () => {
		const storage = createFakeStorage()
		expect(isGelesen(storage, 'wissensstadt/stadt/annaeherung')).toBe(false)
	})

	it('marks a page gelesen once visited', () => {
		const storage = createFakeStorage()
		recordVisit(storage, 'wissensstadt/stadt/annaeherung')
		expect(isGelesen(storage, 'wissensstadt/stadt/annaeherung')).toBe(true)
	})

	it('keeps a page gelesen and leaves other pages alone when visited again', () => {
		const storage = createFakeStorage()
		recordVisit(storage, 'wissensstadt/stadt/annaeherung')
		recordVisit(storage, 'wissensstadt/stadt/annaeherung')
		expect(isGelesen(storage, 'wissensstadt/stadt/annaeherung')).toBe(true)
		expect(isGelesen(storage, 'wissensstadt/stadt/kontexte')).toBe(false)
	})

	it('reads as empty from missing storage', () => {
		const storage = createFakeStorage()
		expect(isGelesen(storage, 'wissensstadt/stadt/annaeherung')).toBe(false)
	})

	it('reads as empty from an empty string in storage', () => {
		const storage = createFakeStorage({ 'xenia:reading-state': '' })
		expect(isGelesen(storage, 'wissensstadt/stadt/annaeherung')).toBe(false)
	})

	it('discards a stored entry with an unknown version', () => {
		const storage = createFakeStorage({
			'xenia:reading-state': JSON.stringify({
				version: 999,
				visits: { 'wissensstadt/stadt/annaeherung': 1 },
			}),
		})
		expect(isGelesen(storage, 'wissensstadt/stadt/annaeherung')).toBe(false)
	})

	it('reads as empty from unparsable JSON in storage', () => {
		const storage = createFakeStorage({ 'xenia:reading-state': 'not json' })
		expect(isGelesen(storage, 'wissensstadt/stadt/annaeherung')).toBe(false)
	})

	it.each([
		['null', null],
		['a number', 7],
		['a list', []],
		['no visits', { version: VERSION }],
		['visits that are null', { version: VERSION, visits: null }],
		['visits that are text', { version: VERSION, visits: 'wissensstadt/stadt/annaeherung' }],
		['visits that are a list', { version: VERSION, visits: ['wissensstadt/stadt/annaeherung'] }],
	])('reads as empty from an entry of the wrong shape, and records over it (%s)', (_, entry) => {
		const storage = createFakeStorage({ [STORAGE_KEY]: JSON.stringify(entry) })
		expect(isGelesen(storage, 'wissensstadt/stadt/annaeherung')).toBe(false)

		recordVisit(storage, 'wissensstadt/stadt/annaeherung')
		expect(isGelesen(storage, 'wissensstadt/stadt/annaeherung')).toBe(true)
	})

	it.each([
		['text', '"gestern"'],
		['null', 'null'],
		['an object', '{}'],
		['too large for a number', '1e999'],
		['negative', '-1'],
		['in the future', String(Date.now() + 24 * 60 * 60 * 1000)],
	])('ignores a visit whose time is broken and keeps the others (%s)', (_, time) => {
		const storage = createFakeStorage({
			[STORAGE_KEY]: `{"version":${VERSION},"visits":{"wissensstadt/stadt/annaeherung":${time},"wissensstadt/stadt/kontexte":1}}`,
		})
		expect(isGelesen(storage, 'wissensstadt/stadt/annaeherung')).toBe(false)
		expect(isGelesen(storage, 'wissensstadt/stadt/kontexte')).toBe(true)
	})

	it('reads as empty, and never throws, from a blocked or throwing storage', () => {
		const storage = createThrowingStorage()
		expect(() => isGelesen(storage, 'wissensstadt/stadt/annaeherung')).not.toThrow()
		expect(isGelesen(storage, 'wissensstadt/stadt/annaeherung')).toBe(false)
	})

	it('never throws when recording a visit to a blocked or throwing storage', () => {
		const storage = createThrowingStorage()
		expect(() => recordVisit(storage, 'wissensstadt/stadt/annaeherung')).not.toThrow()
	})
})

describe('visitedAt', () => {
	it('is undefined before any visit', () => {
		const storage = createFakeStorage()
		expect(visitedAt(storage, 'wissensstadt/stadt/annaeherung')).toBeUndefined()
	})

	it('returns the time a page was recorded', () => {
		const storage = createFakeStorage()
		vi.useFakeTimers()
		vi.setSystemTime(1000)
		recordVisit(storage, 'wissensstadt/stadt/annaeherung')
		vi.useRealTimers()

		expect(visitedAt(storage, 'wissensstadt/stadt/annaeherung')).toBe(1000)
	})

	it('reads as undefined, and never throws, from a blocked or throwing storage', () => {
		const storage = createThrowingStorage()
		expect(() => visitedAt(storage, 'wissensstadt/stadt/annaeherung')).not.toThrow()
		expect(visitedAt(storage, 'wissensstadt/stadt/annaeherung')).toBeUndefined()
	})
})
