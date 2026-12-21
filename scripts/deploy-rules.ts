// Pure rules for the deploy workflow (.github/workflows/deploy.yml): whether the
// static export is flat, and which CloudFront paths a publish has to invalidate.

const NESTED_INDEX = /^(.+)\/index\.html$/

// CloudFront's Function maps /foo to /foo.html, so the export must hold `foo.html`,
// never `foo/index.html`. Only the root index.html may be called index.html.
export function flatExportProblems(files: string[]): string[] {
	return files.flatMap((file) => {
		const match = NESTED_INDEX.exec(file)
		return match ? [`${file} is nested; the export must be flat (${match[1]}.html)`] : []
	})
}

// HTML files that differ between the build and the bucket. Both maps go from the
// relative file path to a content hash (MD5, which is the S3 ETag of a single-part
// upload). A file only in the bucket counts: the publish deletes it.
export function changedHtmlPaths(
	local: Map<string, string>,
	remote: Map<string, string>,
): string[] {
	const files = new Set([...local.keys(), ...remote.keys()])
	return [...files].filter((file) => file.endsWith('.html') && local.get(file) !== remote.get(file))
}

function urlsForPage(file: string): string[] {
	if (file === 'index.html') return ['/', '/index.html']
	return [`/${file.slice(0, -'.html'.length)}`, `/${file}`]
}

// Pagefind keeps fixed names for pagefind.js and pagefind-entry.json while only its chunk
// and fragment names carry hashes (ADR-0006), so every publish invalidates the folder.
const PAGEFIND_PATH = '/pagefind/*'

// Above `threshold` page paths a single wildcard is cheaper and safer than a long list; it
// also covers /pagefind/*.
export function invalidationPaths(changedPages: string[], threshold: number): string[] {
	const paths = changedPages.flatMap(urlsForPage)
	return paths.length > threshold ? ['/*'] : [...paths, PAGEFIND_PATH]
}
