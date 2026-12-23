import { describe, expect, it } from 'vitest'

import { mappingRow } from './__fixtures__/mapping-row'
import {
	deferredOrExcludedWritten,
	deferredRows,
	findPageFindings,
	migratedPlaceholderFindings,
	placeholderAltTexts,
	placeholderFields,
	unmappedRows,
} from './xeniapolis-gate-rules'

const row = mappingRow

describe('unmappedRows', () => {
	it('names a row the importer never found a rule for', () => {
		const table = { rows: [row(), row({ status: 'unmapped' })] }
		expect(unmappedRows(table)).toEqual([row({ status: 'unmapped' })])
	})
})

describe('deferredRows', () => {
	it('names every row still deferred (issue #239), Dossier and Mosaik included', () => {
		const table = {
			rows: [
				row(),
				row({
					status: 'deferred',
					target: { kind: 'dossier', id: 'wissensstadt/bibliothek/dossiers/x' },
				}),
				row({ status: 'deferred', target: null }),
			],
		}
		expect(deferredRows(table)).toHaveLength(2)
	})
})

describe('deferredOrExcludedWritten', () => {
	it('names a deferred Mosaik-Baustein row whose target was already written (no longer out of scope)', () => {
		const table = {
			rows: [
				row({
					status: 'deferred',
					target: { kind: 'mosaikBaustein', id: 'wissensstadt/bibliothek/mosaik-bausteine/x' },
				}),
			],
		}
		expect(
			deferredOrExcludedWritten(table, new Set(['wissensstadt/bibliothek/mosaik-bausteine/x'])),
		).toHaveLength(1)
	})

	it('stays quiet when the target was never written', () => {
		const table = {
			rows: [row({ status: 'deferred', target: { kind: 'seite', id: 'x' } })],
		}
		expect(deferredOrExcludedWritten(table, new Set())).toEqual([])
	})
})

describe('placeholderFields', () => {
	it('flags the scaffolded Platzhalter marker as a whole word', () => {
		expect(placeholderFields('Platzhalter-Angabe zum Platz im Stadtzentrum.')).toEqual([''])
	})

	it('does not flag real prose that merely glues onto "Platzhalter" (issue #239)', () => {
		expect(placeholderFields('Baustellen-Platzhaltersymbol.')).toEqual([])
	})
})

describe('placeholderAltTexts', () => {
	it('does not flag alt text that glues onto "Platzhalter" without a word boundary', () => {
		expect(
			placeholderAltTexts([{ src: './a.gif', alt: 'Platzhalterbild der Startseite' }]),
		).toEqual([])
	})

	it('flags the scaffolded hyphenated Platzhalter alt text', () => {
		expect(
			placeholderAltTexts([{ src: './a.gif', alt: 'Platzhalter-Alt-Text für ein Bild' }]),
		).toEqual(['./a.gif'])
	})
})

describe('findPageFindings', () => {
	it('does not report a body that only glues onto "Platzhalter" as scaffolding (issue #239)', () => {
		const body =
			'Diese Seite bestand im Original nur aus dem Baustellen-Platzhaltersymbol (`baustell.gif`).'
		const frontmatter = {
			title: 'X',
			description: 'X',
			abschnittIds: ['x'],
			quelle: 'X',
		}
		expect(
			findPageFindings(
				'wissensstadt/bibliothek/mosaik-bausteine/x',
				'mosaikBaustein',
				frontmatter,
				body,
			),
		).toBe(undefined)
	})

	it('still reports a body that holds the scaffolded Platzhalter sentence', () => {
		const body = 'Hier lesen Sie künftig den Text dieser Seite. Dieser Text ist ein Platzhalter.'
		const finding = findPageFindings('x', 'seite', {}, body)
		expect(finding?.placeholderFields).toContain('body')
	})
})

describe('migratedPlaceholderFindings', () => {
	it('names a migrated row whose target body still holds Platzhalter text (issue #239)', () => {
		const table = { rows: [row({ status: 'migrated', target: { kind: 'seite', id: 'x' } })] }
		const findings = [
			{
				id: 'x',
				kind: 'seite' as const,
				draft: false,
				missingFields: [],
				placeholderFields: ['body'],
				missingAltTexts: [],
				placeholderAltTexts: [],
			},
		]
		expect(migratedPlaceholderFindings(table, findings)).toEqual(findings)
	})

	it('names a migrated row whose target holds a Platzhalter frontmatter field (issue #239)', () => {
		const table = { rows: [row({ status: 'migrated', target: { kind: 'viertel', id: 'x' } })] }
		const findings = [
			{
				id: 'x',
				kind: 'viertel' as const,
				draft: false,
				missingFields: [],
				placeholderFields: ['steckbrief.imStadtzentrum'],
				missingAltTexts: [],
				placeholderAltTexts: [],
			},
		]
		expect(migratedPlaceholderFindings(table, findings)).toEqual(findings)
	})

	it('names a migrated row whose target holds a Platzhalter alt text (issue #239)', () => {
		const table = { rows: [row({ status: 'migrated', target: { kind: 'viertel', id: 'x' } })] }
		const findings = [
			{
				id: 'x',
				kind: 'viertel' as const,
				draft: false,
				missingFields: [],
				placeholderFields: [],
				missingAltTexts: [],
				placeholderAltTexts: ['./bild.gif'],
			},
		]
		expect(migratedPlaceholderFindings(table, findings)).toEqual(findings)
	})

	it('leaves out a migrated target whose only finding is a missing field or alt text', () => {
		const table = { rows: [row({ status: 'migrated', target: { kind: 'seite', id: 'x' } })] }
		const findings = [
			{
				id: 'x',
				kind: 'seite' as const,
				draft: false,
				missingFields: ['title'],
				placeholderFields: [],
				missingAltTexts: ['./bild.gif'],
				placeholderAltTexts: [],
			},
		]
		expect(migratedPlaceholderFindings(table, findings)).toEqual([])
	})

	it('leaves out a finding for a page no migrated row targets', () => {
		const table = { rows: [row({ status: 'migrated', target: { kind: 'seite', id: 'other' } })] }
		const findings = [
			{
				id: 'x',
				kind: 'seite' as const,
				draft: false,
				missingFields: [],
				placeholderFields: ['body'],
				missingAltTexts: [],
				placeholderAltTexts: [],
			},
		]
		expect(migratedPlaceholderFindings(table, findings)).toEqual([])
	})
})
