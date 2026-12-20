import fs from 'node:fs'
import { register } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

register('./ts-extension-loader.mjs', import.meta.url)

const { flatExportProblems } = await import('./deploy-rules')

// Fails when the static export holds `foo/index.html` instead of `foo.html`. The
// CloudFront Function serves clean URLs from flat files only.

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.resolve(process.argv[2] ?? path.join(repoRoot, 'out'))

const files = fs
	.readdirSync(outDir, { recursive: true, withFileTypes: true })
	.filter((entry) => entry.isFile())
	.map((entry) => path.relative(outDir, path.join(entry.parentPath, entry.name)))
	.map((file) => file.split(path.sep).join('/'))

const problems = flatExportProblems(files)
if (problems.length > 0) {
	for (const problem of problems) console.error(`export:flat-check: ${problem}`)
	process.exit(1)
}
console.log(`export:flat-check: ${files.length} file(s) in ${outDir}, export is flat`)
