import fs from 'node:fs'
import path from 'node:path'

// Which content directory the build reads (content-layer.md, "Building another
// content directory"). The pages, the `@/content` alias of the MDX bodies
// (next.config.ts) and the body images (content-images.mts) all ask this module,
// so one build can't mix two directories. next.config.ts imports it directly:
// it must stay free of `server-only` and of the rest of the content layer.

export const REAL_CONTENT_DIR = 'src/content'

// The `<meta>` name that marks every page of a build from another directory
// (src/app/layout.tsx). `export:content-check` keeps such a build from being deployed.
export const CONTENT_DIR_META_NAME = 'content-dir'

// What a build writes or empties. Content in there would be deleted.
const BUILD_OUTPUT_DIRS = ['public/content', 'out', '.next']

function contains(parent: string, child: string): boolean {
	const relative = path.relative(parent, child)
	return relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative)
}

// The directory `CONTENT_DIR` names, relative to the repo root with forward
// slashes, or the real one when it is unset or empty. It has to be inside the
// repo, since Turbopack resolves no module outside its root.
export function resolveContentDir(
	repoRoot: string,
	value: string | undefined = process.env.CONTENT_DIR,
): string {
	if (!value) return REAL_CONTENT_DIR

	const absolutePath = path.resolve(/* turbopackIgnore: true */ repoRoot, value)
	if (!contains(repoRoot, absolutePath)) {
		throw new Error(`CONTENT_DIR=${value} must be inside the repo`)
	}
	if (!fs.statSync(absolutePath, { throwIfNoEntry: false })?.isDirectory()) {
		throw new Error(`CONTENT_DIR=${value} is not a directory`)
	}
	for (const outputDir of BUILD_OUTPUT_DIRS) {
		const output = path.join(/* turbopackIgnore: true */ repoRoot, outputDir)
		if (contains(output, absolutePath) || contains(absolutePath, output)) {
			throw new Error(`CONTENT_DIR=${value} overlaps ${outputDir}, which a build overwrites`)
		}
	}
	return path.relative(repoRoot, absolutePath).split(path.sep).join('/')
}

// The env files Next.js loads for `next dev` and `next build`.
const ENV_FILES = ['development', 'production']
	.flatMap((mode) => [`.env.${mode}.local`, `.env.${mode}`])
	.concat('.env.local', '.env')

// Fails when an env file sets `CONTENT_DIR`. Next.js would read it there, but
// content-images.mts runs before Next.js and sees only the shell's variables, so
// the images would come from another directory than the pages.
export function rejectContentDirInEnvFile(repoRoot: string): void {
	for (const name of ENV_FILES) {
		const file = path.join(/* turbopackIgnore: true */ repoRoot, name)
		if (!fs.existsSync(file)) continue
		if (/^\s*(?:export\s+)?CONTENT_DIR\s*=/m.test(fs.readFileSync(file, 'utf8'))) {
			throw new Error(`${name} sets CONTENT_DIR; set it on the command instead`)
		}
	}
}
