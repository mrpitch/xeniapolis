import { describe, expect, it } from 'vitest'

import { changedHtmlPaths, flatExportProblems, invalidationPaths } from './deploy-rules'

describe('flatExportProblems', () => {
	it('accepts flat files and the root index.html', () => {
		expect(
			flatExportProblems([
				'index.html',
				'wissensstadt/stadt.html',
				'wissensstadt/stadt/ein-viertel.html',
			]),
		).toEqual([])
	})

	it('names every nested index.html', () => {
		expect(
			flatExportProblems(['index.html', 'wissensstadt/stadt/index.html', 'a/b/index.html']),
		).toEqual([
			'wissensstadt/stadt/index.html is nested; the export must be flat (wissensstadt/stadt.html)',
			'a/b/index.html is nested; the export must be flat (a/b.html)',
		])
	})
})

describe('changedHtmlPaths', () => {
	it('lists new and changed pages, not unchanged ones', () => {
		const local = new Map([
			['wissensstadt/stadt.html', 'a'],
			['neu.html', 'b'],
			['gleich.html', 'c'],
		])
		const remote = new Map([
			['wissensstadt/stadt.html', 'x'],
			['gleich.html', 'c'],
		])
		expect(changedHtmlPaths(local, remote).sort()).toEqual(['neu.html', 'wissensstadt/stadt.html'])
	})

	it('includes pages that are only in the bucket, since the sync deletes them', () => {
		expect(changedHtmlPaths(new Map(), new Map([['weg.html', 'a']]))).toEqual(['weg.html'])
	})

	it('ignores files that are not HTML', () => {
		expect(changedHtmlPaths(new Map([['a.js', '1']]), new Map())).toEqual([])
	})
})

describe('invalidationPaths', () => {
	it('maps pages to their clean URL and their file URL', () => {
		expect(invalidationPaths(['wissensstadt/stadt.html', 'a/b.html', 'index.html'], 50)).toEqual([
			'/wissensstadt/stadt',
			'/wissensstadt/stadt.html',
			'/a/b',
			'/a/b.html',
			'/',
			'/index.html',
			'/pagefind/*',
		])
	})

	it('falls back to a wildcard above the threshold', () => {
		expect(invalidationPaths(['a.html', 'b.html', 'c.html'], 5)).toEqual(['/*'])
	})

	it('counts only page paths against the threshold, not the pagefind path', () => {
		expect(invalidationPaths(['a.html', 'b.html'], 4)).toEqual([
			'/a',
			'/a.html',
			'/b',
			'/b.html',
			'/pagefind/*',
		])
	})

	it('invalidates the search index even when no page changed', () => {
		expect(invalidationPaths([], 50)).toEqual(['/pagefind/*'])
	})
})
