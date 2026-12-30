import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { configDefaults, defineConfig } from 'vitest/config'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

// Tests that can share a worker (issue #383). Vitest gives every test file its own
// worker, which imports React, Base UI and the content layer again each time. Tests
// mock and stub only through `vi` (testing-conventions.md), so a file that doesn't
// import it leaves nothing behind for the next one. Any other file keeps its own
// worker, because its mocks would leak. src/app/ is left out, because its folder
// names hold glob characters.
const sharedWorkerTests = ['src/components', 'src/lib']
	.flatMap((dir) =>
		fs
			.readdirSync(path.join(rootDir, dir), { recursive: true, encoding: 'utf8' })
			.map((file) => path.posix.join(dir, file)),
	)
	.filter((file) => /\.test\.tsx?$/.test(file))
	.filter((file) => {
		const source = fs.readFileSync(path.join(rootDir, file), 'utf8')
		return !/import \{[^}]*\bvi\b[^}]*\} from 'vitest'/.test(source)
	})

// e2e/ holds Playwright specs (issue #195), run by `pnpm test:e2e`, not Vitest.
// cdk/ is its own package with Jest tests (issue #4), run by `pnpm test` inside it.
const exclude = [...configDefaults.exclude, 'e2e/**', 'cdk/**']

export default defineConfig({
	resolve: {
		alias: {
			'@': path.join(rootDir, 'src'),
			'@scripts': path.join(rootDir, 'scripts'),
			// Next special-cases this bare import at build time; vitest needs its
			// own stand-in (vitest.server-only-stub.ts) for a test that imports
			// @/lib/content, which pulls it in.
			'server-only': path.join(rootDir, 'vitest.server-only-stub.ts'),
		},
	},
	test: {
		projects: [
			{
				extends: true,
				test: { name: 'shared', include: sharedWorkerTests, exclude, isolate: false },
			},
			{
				extends: true,
				test: { name: 'isolated', exclude: [...exclude, ...sharedWorkerTests] },
			},
		],
	},
})
