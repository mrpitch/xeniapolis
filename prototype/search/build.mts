// PROTOTYPE (issue #272, throwaway). Run after `pnpm build`: indexes out/ with Pagefind,
// builds a MiniSearch index from the content graph, bundles the browser client and writes
// out/prototype-search/. Pagefind runs first so it never indexes the prototype page.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { register } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

register('../../scripts/ts-extension-loader.mjs', import.meta.url)

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../..')
const outDir = path.join(root, 'out')
const protoDir = path.join(outDir, 'prototype-search')

fs.rmSync(protoDir, { recursive: true, force: true })
execFileSync('pnpm', ['exec', 'pagefind', '--site', 'out', '--output-path', 'out/pagefind'], {
	cwd: root,
	stdio: 'inherit',
})

const { buildContentGraph } = await import('../../src/lib/content/index')
const { default: MiniSearch } = await import('minisearch')
const { MINI_OPTIONS } = await import('./terms')

const graph = buildContentGraph(path.join(root, 'src/content'))
const docs: {
	id: string
	url: string
	kind: string
	title: string
	description: string
	text: string
}[] = []
const seen = new Set<string>()
const { flattenNavigation } = await import('../../src/lib/content/index')
for (const link of flattenNavigation(graph.sitemap)) {
	const url = (link as { url?: string; href?: string }).url ?? (link as { href?: string }).href
	if (!url || seen.has(url)) continue
	const resolved = graph.resolveUrl(url.replace(/^\//, '')) ?? graph.resolveUrl(url)
	const doc = (resolved as { document?: Record<string, unknown>; kind?: string } | undefined)
		?.document
	if (!doc || typeof doc.body !== 'string') continue
	seen.add(url)
	docs.push({
		id: url,
		url,
		kind: String((resolved as { kind?: string }).kind ?? ''),
		title: String(doc.title ?? ''),
		description: String(doc.description ?? ''),
		text: stripMdx(doc.body),
	})
}

function stripMdx(body: string): string {
	return body
		.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
		.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/<[^>]+>/g, ' ')
		.replace(/^#{1,6}\s+/gm, '')
		.replace(/[*_`>]/g, '')
		.replace(/\s+/g, ' ')
		.trim()
}

const mini = new MiniSearch(MINI_OPTIONS as never)
mini.addAll(docs.map(({ text, ...rest }) => ({ ...rest, text })))

fs.mkdirSync(protoDir, { recursive: true })
fs.writeFileSync(path.join(protoDir, 'minisearch-index.json'), JSON.stringify(mini))
fs.writeFileSync(
	path.join(protoDir, 'minisearch-docs.json'),
	JSON.stringify(Object.fromEntries(docs.map((d) => [d.url, d.text]))),
)

const { build } = await import('esbuild')
await build({
	entryPoints: [path.join(here, 'client.ts')],
	bundle: true,
	minify: true,
	format: 'esm',
	outfile: path.join(protoDir, 'client.js'),
})
fs.copyFileSync(path.join(here, 'index.html'), path.join(protoDir, 'index.html'))

console.log(`prototype-search: ${docs.length} documents indexed into ${protoDir}`)
