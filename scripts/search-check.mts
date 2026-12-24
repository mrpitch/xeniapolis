import fs from 'node:fs'
import { register } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import zlib from 'node:zlib'

// The backstop for the search index (ADR-0006). Run after `pnpm search:index`,
// it reads the Pagefind fragments in `out/pagefind/` and checks them against the
// built HTML:
//   - 404, the not-found page and the sitemap are not in the index;
//   - every other built page is (Hub lists, Kapitel pages and the legal pages
//     included);
//   - every page of a Strang has its strang filter, which its result shows;
//   - no page's header, footer or nav text ended up in its fragment.

register('./ts-extension-loader.mjs', import.meta.url)

const scriptsDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(scriptsDir, '..')
const outDir = path.resolve(process.argv[2] ?? path.join(repoRoot, 'out'))

const { STRAENGE } = await import('../src/lib/content/index')

// Pages that must stay out of the index: Next's own pages and the generated sitemap.
const EXCLUDED_PAGES = new Set(['/404.html', '/_not-found.html', '/sitemap.html'])

// Chrome that `pagefind.yml` excludes by selector.
const CHROME_TAGS = ['header', 'footer', 'nav']

// A Pagefind fragment is gzip over `pagefind_dcd` followed by JSON.
const FRAGMENT_PREFIX_LENGTH = 'pagefind_dcd'.length

interface Fragment {
	url: string
	content: string
	filters: Record<string, string[]>
}

function readFragments(dir: string): Fragment[] {
	const fragmentDir = path.join(dir, 'pagefind', 'fragment')
	if (!fs.existsSync(fragmentDir)) {
		console.error(`search:check: no Pagefind index in ${fragmentDir}; run pnpm search:index first`)
		process.exit(1)
	}
	return fs.readdirSync(fragmentDir).map((name) => {
		const bytes = zlib.gunzipSync(fs.readFileSync(path.join(fragmentDir, name)))
		return JSON.parse(bytes.subarray(FRAGMENT_PREFIX_LENGTH).toString('utf8')) as Fragment
	})
}

// The URL Pagefind records for a built file: `/impressum.html`, and `/` for the root `index.html`.
function pagefindUrl(relativePath: string): string {
	const url = `/${relativePath.split(path.sep).join('/')}`
	return url.replace(/(^|\/)index\.html$/, '$1')
}

// Whether a page belongs to a Strang: its first segment is the Strang's top folder (ADR-0007).
function isInStrang(url: string): boolean {
	const [, topSegment] = url.replace(/\.html$/, '').split('/')
	return STRAENGE.some((strang) => strang === topSegment)
}

function listPages(dir: string): string[] {
	return fs
		.readdirSync(dir, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
		.map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)))
		.filter((file) => !file.startsWith(`pagefind${path.sep}`))
}

const ENTITIES: Record<string, string> = {
	amp: '&',
	lt: '<',
	gt: '>',
	quot: '"',
	apos: "'",
	nbsp: ' ',
}

function textOf(html: string): string {
	return html
		.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ')
		.replace(/<[^>]*>/g, ' ')
		.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (match, hex, dec, name) => {
			if (hex) return String.fromCodePoint(parseInt(hex, 16))
			if (dec) return String.fromCodePoint(parseInt(dec, 10))
			return ENTITIES[name] ?? match
		})
		.replace(/\s+/g, ' ')
		.trim()
}

// The text of each header, footer and nav element, as long as it holds at least
// two words (a lone label such as "Menü" may appear in a body too).
function chromeTexts(html: string): { tag: string; text: string }[] {
	return CHROME_TAGS.flatMap((tag) =>
		[...html.matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'g'))]
			.map(([, inner]) => ({ tag, text: textOf(inner) }))
			.filter(({ text }) => text.split(' ').length >= 2),
	)
}

// The page's own text, chrome left out.
function ownText(html: string): string {
	const [body] = /<body\b[\s\S]*/.exec(html) ?? [html]
	return textOf(
		CHROME_TAGS.reduce(
			(rest, tag) => rest.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?</${tag}>`, 'g'), ' '),
			body,
		),
	)
}

function occurrences(text: string, part: string): number {
	return text.split(part).length - 1
}

const fragments = new Map(readFragments(outDir).map((fragment) => [fragment.url, fragment]))
const pages = listPages(outDir)
const problems: string[] = []

for (const page of pages) {
	const url = pagefindUrl(page)
	const fragment = fragments.get(url)

	if (EXCLUDED_PAGES.has(url)) {
		if (fragment) problems.push(`${url} is in the search index but must stay out`)
		continue
	}
	if (!fragment) {
		problems.push(`${url} is a built page but missing from the search index`)
		continue
	}

	if (isInStrang(url) && !fragment.filters.strang) {
		problems.push(`${url} has no strang filter in the search index`)
	}

	const content = fragment.content.replace(/\s+/g, ' ')
	const html = fs.readFileSync(path.join(outDir, page), 'utf8')
	const own = ownText(html)
	for (const { tag, text } of chromeTexts(html)) {
		// A breadcrumb or a Menu can hold nothing but a title the page shows too.
		if (occurrences(content, text) > occurrences(own, text)) {
			problems.push(`${url} has its ${tag} text in the search index: "${text.slice(0, 60)}"`)
		}
	}
}

const pageUrls = new Set(pages.map(pagefindUrl))
for (const url of fragments.keys()) {
	if (!pageUrls.has(url)) problems.push(`${url} is in the search index but is no built page`)
}

if (problems.length > 0) {
	for (const problem of problems) console.error(`search:check: ${problem}`)
	process.exit(1)
}

console.log(`search:check: ${fragments.size} indexed page(s) OK in ${outDir}`)
