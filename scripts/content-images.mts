import fs from 'node:fs'
import { register } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import sharp from 'sharp'

register('./ts-extension-loader.mjs', import.meta.url)

const scriptsDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(scriptsDir, '..')
// `next dev` shows Drafts, so `pnpm dev` copies their images too (`--drafts`).
const args = process.argv.slice(2)
const development = args.includes('--drafts')
const [contentDirArg, publicDirArg] = args.filter((arg) => arg !== '--drafts')
const publicDir = path.resolve(publicDirArg ?? path.join(repoRoot, 'public'))
// Body images live under public/content/ so they can't collide with hand-authored static
// assets in public/ (issue #35); the body image's src is /content/<path> to match.
const imagesDir = path.join(publicDir, 'content')

const { buildContentGraph, ContentValidationError, rejectContentDirInEnvFile, resolveContentDir } =
	await import('../src/lib/content/index')
const { smallImageSizes, smallImageSrc } = await import('../src/lib/schaubild/index')

// The version of a scene's picture for the still pictures of the overview and the strip (issue #356):
// no larger than it stands there. One that would not get smaller is the full one.
async function writeSmallImage(from: string, to: string, size: { width: number; height: number }) {
	fs.mkdirSync(path.dirname(to), { recursive: true })
	const small = await sharp(from)
		.resize({ ...size, fit: 'outside', withoutEnlargement: true })
		.toBuffer()
	if (small.length < fs.statSync(from).size) fs.writeFileSync(to, small)
	else fs.copyFileSync(from, to)
}

rejectContentDirInEnvFile(repoRoot)
const contentDir = path.resolve(contentDirArg ?? path.join(repoRoot, resolveContentDir(repoRoot)))

try {
	const graph = buildContentGraph(contentDir, { development })

	// The folder may hold the images of a build from another content directory, and `next build`
	// would publish them with this one.
	fs.rmSync(imagesDir, { recursive: true, force: true })

	for (const relativePath of graph.bodyImages) {
		const from = path.join(contentDir, relativePath)
		const to = path.join(imagesDir, relativePath)
		fs.mkdirSync(path.dirname(to), { recursive: true })
		fs.copyFileSync(from, to)
	}

	const smallImages = graph.schaubilder.flatMap(({ id, scene }) =>
		[...smallImageSizes(scene)].map(([src, size]) => ({
			from: path.join(contentDir, id, src),
			to: path.join(imagesDir, id, smallImageSrc(src)),
			size,
		})),
	)
	await Promise.all(smallImages.map(({ from, to, size }) => writeSmallImage(from, to, size)))

	console.log(
		`content:images: copied ${graph.bodyImages.length} body image(s) into ${imagesDir}, ${smallImages.length} with a small version`,
	)
} catch (error) {
	if (error instanceof ContentValidationError) {
		console.error(`content:images: ${error.message}`)
		process.exit(1)
	}
	throw error
}
