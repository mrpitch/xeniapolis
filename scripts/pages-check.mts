import fs from 'node:fs'
import { register } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// The backstop for site-wide page rules. Page routes arrive one content type at
// a time, so this checks what the static export actually built: every page is in
// sitemap.xml, and its head has a canonical link and Open Graph tags that point
// at the page itself. No page, link, canonical link or sitemap.xml entry may sit
// at an address from before the Stränge (ADR-0007): the host redirects those, so
// a leftover would go unnoticed.

register('./ts-extension-loader.mjs', import.meta.url)

const scriptsDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(scriptsDir, '..')
const outDir = path.resolve(process.argv[2] ?? path.join(repoRoot, 'out'))

const { URL_FUNCTION } = await import('../cdk/lib/url-function')

// Next's own pages for a static export, not content — never expected in the Sitemap.
// Only their links are checked.
const EXEMPT_NAMES = new Set(['404.html', '_not-found.html'])
const isExempt = (file: string) => EXEMPT_NAMES.has(path.basename(file))

const REQUIRED_OPEN_GRAPH = ['og:title', 'og:description', 'og:url', 'og:site_name']

function listHtmlFiles(dir: string): string[] {
	return fs
		.readdirSync(dir, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
		.map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)))
}

// A built page's URL is its path under `out/`, minus the `.html` extension and
// any trailing `/index` — the same rule `next export` itself uses to turn a
// route into a static file.
function urlForPage(relativePath: string): string {
	const withoutExtension = relativePath.slice(0, -'.html'.length).split(path.sep).join('/')
	const withoutIndex = withoutExtension.replace(/(^|\/)index$/, '')
	return withoutIndex === '' ? '/' : `/${withoutIndex}`
}

function listSitemapEntries(sitemapPath: string): URL[] {
	const xml = fs.readFileSync(sitemapPath, 'utf8')
	return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]))
}

type UrlFunction = (event: {
	request: { uri: string; rawQueryString: () => string | undefined }
}) => { statusCode?: number }

// The host's own redirect rules, run as they are instead of copied here.
const urlFunction = new Function(`${URL_FUNCTION}; return handler;`)() as UrlFunction

// An address is old when the host moves its first segment for good (301; the
// redirect on `/` is a temporary 302). Only that segment is asked about, because
// the host never redirects a path with a dot, yet a file at an old address is
// just as gone.
function isOldAddress(pathname: string): boolean {
	const firstSegment = pathname.split('/')[1].replace(/\.html$/, '')
	const request = { uri: `/${firstSegment}`, rawQueryString: () => undefined }
	return urlFunction({ request }).statusCode === 301
}

// The attributes of each tag with one of these names, whatever their order or
// the whitespace between them.
function tagAttributes(html: string, names: readonly string[]): Map<string, string>[] {
	return [...html.matchAll(new RegExp(`<(?:${names.join('|')})\\b[^>]*>`, 'g'))].map(
		([tag]) =>
			new Map([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, name, value]) => [name, value])),
	)
}

function headProblems(html: string, url: string): string[] {
	const problems: string[] = []
	const tags = tagAttributes(html, ['link', 'meta'])
	const openGraph = (property: string) =>
		tags.find((tag) => tag.get('property') === property)?.get('content')

	const canonical = tags.find((tag) => tag.get('rel') === 'canonical')?.get('href')
	if (canonical === undefined) {
		problems.push('has no canonical link')
	} else {
		const canonicalPath = new URL(canonical).pathname
		if (isOldAddress(canonicalPath)) {
			problems.push(`has a canonical link to the old address ${canonicalPath}`)
		} else if (canonicalPath !== url) {
			problems.push(`has a canonical link to ${canonicalPath}`)
		}
	}

	for (const property of REQUIRED_OPEN_GRAPH) {
		if (!openGraph(property)) problems.push(`has no ${property}`)
	}

	const openGraphUrl = openGraph('og:url')
	if (openGraphUrl && canonical !== undefined && openGraphUrl !== canonical) {
		problems.push(`has og:url ${openGraphUrl}, not its canonical ${canonical}`)
	}

	return problems
}

// Every link of a page that stays on the site: root-relative, relative or with
// the site's own host, over http too.
function linkProblems(html: string, url: string, siteUrl: URL): string[] {
	const oldAddresses = new Set<string>()
	for (const tag of tagAttributes(html, ['a', 'area'])) {
		const link = URL.parse(tag.get('href') ?? '', new URL(url, siteUrl))
		if (link?.host === siteUrl.host && isOldAddress(link.pathname)) oldAddresses.add(link.pathname)
	}
	return [...oldAddresses].map((address) => `links to the old address ${address}`)
}

const htmlFiles = listHtmlFiles(outDir)
const pages = htmlFiles.filter((file) => !isExempt(file))
const sitemapEntries = listSitemapEntries(path.join(outDir, 'sitemap.xml'))
const sitemapUrls = new Set(sitemapEntries.map((entry) => entry.pathname))
// Any entry names the site's own host.
const [siteUrl] = sitemapEntries
if (!siteUrl) {
	console.error('pages:check: sitemap.xml has no entries')
	process.exit(1)
}

const pageProblems = htmlFiles.flatMap((file) => {
	const url = urlForPage(file)
	const html = fs.readFileSync(path.join(outDir, file), 'utf8')
	const problems = linkProblems(html, url, siteUrl)
	if (!isExempt(file)) {
		if (isOldAddress(url)) problems.push('is built at an old address')
		if (!sitemapUrls.has(url)) problems.push('is a built page but missing from sitemap.xml')
		problems.push(...headProblems(html, url))
	}
	return problems.map((problem) => `${url} ${problem}`)
})

const problems = [
	...pageProblems,
	...[...sitemapUrls]
		.filter(isOldAddress)
		.map((address) => `sitemap.xml lists the old address ${address}`),
]

if (problems.length > 0) {
	for (const problem of problems) {
		console.error(`pages:check: ${problem}`)
	}
	process.exit(1)
}

console.log(`pages:check: ${pages.length} built page(s) OK in ${outDir}`)
