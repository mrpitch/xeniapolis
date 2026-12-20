import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { register } from 'node:module'
import path from 'node:path'

register('./ts-extension-loader.mjs', import.meta.url)

const { changedHtmlPaths, invalidationPaths } = await import('./deploy-rules')

// Prints the CloudFront paths to invalidate, one per line: usage
//   invalidation-paths.mts <outDir> <remote.json> <threshold>
// remote.json is `aws s3api list-objects-v2 --query 'Contents[].{Key:Key,ETag:ETag}'`
// (null for an empty bucket). Run it before the sync, while the bucket still holds the
// previous publish.

const [outArg, remoteArg, thresholdArg] = process.argv.slice(2)
if (!outArg || !remoteArg || !thresholdArg) {
	console.error('usage: invalidation-paths.mts <outDir> <remote.json> <threshold>')
	process.exit(2)
}
const outDir = path.resolve(outArg)
const threshold = Number(thresholdArg)

const remoteList: { Key: string; ETag: string }[] =
	JSON.parse(fs.readFileSync(remoteArg, 'utf8') || 'null') ?? []
const remote = new Map(remoteList.map(({ Key, ETag }) => [Key, ETag.replaceAll('"', '')]))

const local = new Map(
	fs
		.readdirSync(outDir, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
		.map((entry) => path.join(entry.parentPath, entry.name))
		.map((file) => [
			path.relative(outDir, file).split(path.sep).join('/'),
			createHash('md5').update(fs.readFileSync(file)).digest('hex'),
		]),
)

for (const line of invalidationPaths(changedHtmlPaths(local, remote), threshold)) {
	console.log(line)
}
