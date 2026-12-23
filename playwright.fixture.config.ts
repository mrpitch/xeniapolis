import { defineConfig } from 'playwright/test'

import baseConfig from './playwright.config'

// The specs for a build of the fixture content directory: `pnpm build:fixture`, then
// `pnpm test:e2e:fixture`. The specs for the real content are in playwright.config.ts.
export default defineConfig(baseConfig, {
	testDir: 'e2e/fixture-build',
	testIgnore: [],
})
