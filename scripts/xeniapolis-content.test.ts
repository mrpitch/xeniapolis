import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { buildContentGraph, deriveId, splitDocument } from '@/lib/content'

import { stripImagesAndLinks } from './xeniapolis-source-gate-rules'

// The Xeniapolis import's written content, read the way the site reads it
// (epic #170): through the content layer's own loader, with its validation,
// not through the gate's own file walk.
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const contentDir = path.join(repoRoot, 'src/content')
const mappingFile = path.join(repoRoot, 'docs/reference/xeniapolis-import-mapping.json')

interface Row {
	status: string
	sourceFile: string | null
	target: { kind: string; id: string } | null
}

const rows: readonly Row[] = JSON.parse(fs.readFileSync(mappingFile, 'utf8')).rows

function documentIds(): string[] {
	return fs
		.readdirSync(contentDir, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile() && entry.name === 'index.mdx')
		.map((entry) => deriveId(path.relative(contentDir, path.join(entry.parentPath, entry.name))))
}

describe('written Xeniapolis content through the content loader', () => {
	// development: true keeps Drafts in, so a written Entwurf is validated too.
	const graph = buildContentGraph(contentDir, { development: true })

	it('loads and validates every written page, each one reachable in the graph', () => {
		const unreachable = documentIds().filter((id) => graph.getBreadcrumbs(id).length === 0)

		expect(unreachable).toEqual([])
	})

	it('has a page for every migrated row of the mapping table that names a target', () => {
		const written = new Set(documentIds())
		const missing = rows
			.filter((row) => row.status === 'migrated' && row.target !== null)
			.map((row) => row.target?.id ?? '')
			.filter((id) => !written.has(id))

		expect(missing).toEqual([])
	})
})

// The transcribed source pages live in this repo, under
// docs/reference/xeniapolis-source/ (issue #241); a row's `sourceFile` is
// relative to the repo root.
const sourceRoot = repoRoot

// A page's prose as an ordered list of words, with what the import takes out
// or rewrites left out: images, link targets, `[sic]` marks, Markdown
// punctuation.
function words(markdown: string): string[] {
	return (
		stripImagesAndLinks(markdown)
			.replaceAll('[sic]', '')
			.match(/[^\s*_#>|\\-]+/g) ?? []
	)
}

describe('words', () => {
	it('keeps a link’s own text when its label holds a nested [sic], dropping only the href', () => {
		expect(words('[Atelier uznd [sic] Innovatoren](/alt/pfad)')).toEqual([
			'Atelier',
			'uznd',
			'Innovatoren',
		])
	})
})

describe('written Xeniapolis bodies against the source pages', () => {
	// Written pages that cite one source each; a page fed by several sources
	// (Viertel, Zentrum) is a composition, not a copy.
	const targetCounts = new Map<string, number>()
	for (const row of rows) {
		if (row.status === 'migrated' && row.target !== null) {
			targetCounts.set(row.target.id, (targetCounts.get(row.target.id) ?? 0) + 1)
		}
	}
	// wissensstadt/chronik/erlangen-1997 takes its metadata from its mapped source
	// (fuehrung/netzwerk-der-innovatoren.mdx, the event notice) but its body
	// from the Führung start page, so its mapped source doesn't hold its words.
	// wissensstadt/mitwirkende is the credits Seite written in #221: its body is this repo's own
	// sentence, the list comes from the Aufsätze.
	// The Telepolis Dossier's own index.mdx (issue #234): its mapped source,
	// telepolis/index.mdx, is the old repo's own migration note about its
	// archive (Rechtschreib-/[sic]-Konvention, nicht übernommene Seiten,
	// fehlende Bilder) — not 1996 Xenia prose, so the Dossier states the same
	// facts in its own words rather than transcribing it.
	const BODY_FROM_ANOTHER_SOURCE = new Set([
		'wissensstadt/chronik/erlangen-1997',
		'wissensstadt/mitwirkende',
		'wissensstadt/bibliothek/dossiers/xenia-in-telepolis-95',
	])
	// atelier-fuer-innovatoren's own source file (issue #234) carries a pair of
	// C1 control bytes (U+0084/U+0093, confirmed with `od -c`) around
	// "Wissensarchitekturen" — mojibake from the old site's own Windows-1252
	// quotation marks, not valid characters the Verbatim-Regel can preserve.
	// The written page keeps the plain word; `words()` has no decoration rule
	// for control characters, so this one word-order check can't see past them.
	const WORD_ORDER_EXEMPT = new Set([
		'wissensstadt/bibliothek/dossiers/xenia-in-telepolis-95/atelier-fuer-innovatoren',
	])
	const singleSource = rows.filter(
		(row) =>
			row.status === 'migrated' &&
			row.sourceFile !== null &&
			row.target !== null &&
			targetCounts.get(row.target.id) === 1 &&
			!BODY_FROM_ANOTHER_SOURCE.has(row.target.id) &&
			!WORD_ORDER_EXEMPT.has(row.target.id) &&
			fs.existsSync(path.join(contentDir, row.target.id, 'index.mdx')),
	)

	it('keeps every written word of a single-source page, in order, with nothing added or reworded', () => {
		const changed: string[] = []

		for (const row of singleSource) {
			const target = row.target?.id ?? ''
			const writtenFile = path.join(target, 'index.mdx')
			const written = splitDocument(
				writtenFile,
				fs.readFileSync(path.join(contentDir, writtenFile), 'utf8'),
			).body
			// A body still scaffolded with Platzhalter has no source text to hold up.
			if (written.includes('Platzhalter')) continue
			const source = splitDocument(
				row.sourceFile ?? '',
				fs.readFileSync(path.join(sourceRoot, row.sourceFile ?? ''), 'utf8'),
			).body

			const sourceWords = words(source)
			let cursor = 0
			for (const word of words(written)) {
				const found = sourceWords.indexOf(word, cursor)
				if (found === -1) {
					changed.push(`${target}: "${word}" is not in ${row.sourceFile} after word ${cursor}`)
					break
				}
				cursor = found + 1
			}
		}

		expect(changed).toEqual([])
	})
})
