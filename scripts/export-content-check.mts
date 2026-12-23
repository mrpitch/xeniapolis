import fs from 'node:fs'
import { register } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

register('./ts-extension-loader.mjs', import.meta.url)

const { CONTENT_DIR_META_NAME } = await import('../src/lib/content/index')

// The deploy's guard against publishing fixtures or unreleased texts: fails when `out/` was built
// with `CONTENT_DIR` set. It reads the mark the root layout puts into every page of such a build,
// not the environment, so it holds for whatever built `out/`.

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.resolve(process.argv[2] ?? path.join(repoRoot, 'out'))

const pages = fs
	.readdirSync(outDir, { recursive: true, withFileTypes: true })
	.filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
	.map((entry) => path.join(entry.parentPath, entry.name))

if (pages.length === 0) {
	console.error(`export:content-check: no pages in ${outDir}`)
	process.exit(1)
}

const mark = `<meta name="${CONTENT_DIR_META_NAME}"`
const marked = pages.filter((page) => fs.readFileSync(page, 'utf8').includes(mark))
if (marked.length > 0) {
	console.error(
		`export:content-check: ${marked.length} page(s) in ${outDir} were built with CONTENT_DIR set, such as ${path.relative(outDir, marked[0])}; build again without it`,
	)
	process.exit(1)
}

console.log(`export:content-check: ${pages.length} page(s) in ${outDir} come from the real content`)
