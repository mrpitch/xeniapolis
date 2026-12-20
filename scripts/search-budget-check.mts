import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// The size budget for the search index (ADR-0006, issue #284). Run after
// `pnpm search:index`, it sums the bytes under `out/pagefind/` and fails the
// build once that total passes a limit set from a real measurement, so a size
// regression is caught before deploy. See docs/reference/global/search-index.md
// for the measurement the limit comes from.

const scriptsDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(scriptsDir, '..')
const outDir = path.resolve(process.argv[2] ?? path.join(repoRoot, 'out'))

// Measured 2026-12-20 on the full build: 1,706,318 bytes, 16 index chunks
// (docs/reference/global/search-index.md). 7 MiB is about 4.3x that, matching
// the 4x corpus-growth headroom ADR-0006 already uses to size other engines.
const DEFAULT_LIMIT_BYTES = 7 * 1024 * 1024

// A second CLI arg overrides the limit, for tests that run against a fixture
// index far smaller than the real one and need their own limit to test
// "under", "at" and "over".
const limitArg = process.argv[3]
const limitBytes = limitArg === undefined ? DEFAULT_LIMIT_BYTES : Number(limitArg)
if (Number.isNaN(limitBytes)) {
	console.error(`search:budget: limit argument "${limitArg}" is not a number`)
	process.exit(1)
}

function totalBytes(dir: string): number {
	return fs
		.readdirSync(dir, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile())
		.reduce((sum, entry) => sum + fs.statSync(path.join(entry.parentPath, entry.name)).size, 0)
}

function chunkCount(dir: string): number {
	const indexDir = path.join(dir, 'index')
	if (!fs.existsSync(indexDir)) return 0
	return fs.readdirSync(indexDir).filter((name) => name.endsWith('.pf_index')).length
}

const pagefindDir = path.join(outDir, 'pagefind')
if (!fs.existsSync(pagefindDir)) {
	console.error(`search:budget: no Pagefind index in ${pagefindDir}; run pnpm search:index first`)
	process.exit(1)
}

const size = totalBytes(pagefindDir)
const chunks = chunkCount(pagefindDir)
const report = `${size} byte(s), ${chunks} chunk(s)`

if (size > limitBytes) {
	console.error(
		`search:budget: index is ${report}, over the ${limitBytes} byte budget in ${pagefindDir}`,
	)
	process.exit(1)
}

console.log(
	`search:budget: index is ${report}, within the ${limitBytes} byte budget in ${pagefindDir}`,
)
