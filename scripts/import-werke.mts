// Imports the prepared, unreleased texts and pictures and checks their wording
// (issue #334). Everything it writes must be ignored by git.
//
//   pnpm import:werke <source-dir> [--dir content-local]
//
// Writes <dir>/content (build it with CONTENT_DIR) and <dir>/berichte, and reads
// <dir>/import.json (ImportConfig, import-werke-tree.ts) if there is one.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { register } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

register('./ts-extension-loader.mjs', import.meta.url)

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { importWerke } = await import('./import-werke-tree')
const { checkWording, wordingReport } = await import('./wording-check-tree')

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: { dir: { type: 'string', default: 'content-local' } },
})
const [source] = positionals
if (!source) {
	console.error('import:werke: usage: import-werke.mts <source-dir> [--dir <ignored-dir>]')
	process.exit(1)
}

const directory = path.resolve(repoRoot, values.dir)
try {
	// Fails for a path inside the repo that git would pick up.
	execFileSync('git', ['check-ignore', '-q', path.join(directory, 'probe')], { cwd: repoRoot })
} catch {
	console.error(`import:werke: ${directory} is not ignored by git, so nothing is written there`)
	process.exit(1)
}

const content = path.join(directory, 'content')
const reports = path.join(directory, 'berichte')
const configFile = path.join(directory, 'import.json')
const config = fs.existsSync(configFile) ? JSON.parse(fs.readFileSync(configFile, 'utf8')) : {}

const result = importWerke(path.resolve(source), content, {
	base: path.join(repoRoot, 'src/content'),
	config,
})
const checked = checkWording(path.resolve(source), content)
fs.mkdirSync(reports, { recursive: true })
fs.writeFileSync(path.join(reports, 'wording-check.md'), wordingReport(checked))
fs.writeFileSync(path.join(reports, 'import.json'), JSON.stringify(result, null, '\t'))

// Only counts are printed: a log must not carry the texts.
const deviations = checked.reduce(
	(sum, text) => sum + text.deviations.length + text.footnoteDeviations.length,
	0,
)
console.log(
	`import:werke: ${result.written.length} text(s) written, ${result.skipped.length} skipped, ${deviations} deviation(s); reports in ${path.relative(repoRoot, reports)}`,
)
