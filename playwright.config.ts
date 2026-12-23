import { defineConfig } from 'playwright/test'

// First-paint check against the static export (issue #195): `pnpm build` writes `out/`, then this
// serves it the same way the host does (`scripts/serve-out.mts` — `next start` doesn't serve an
// `output: 'export'` build) and runs the e2e/ specs against it.
export default defineConfig({
	testDir: 'e2e',
	// These need a build of the fixture content directory (playwright.fixture.config.ts).
	testIgnore: 'fixture-build/**',
	// A stray `test.only` would skip every other spec and still pass in CI.
	forbidOnly: Boolean(process.env.CI),
	webServer: {
		command: 'pnpm serve:out',
		url: 'http://127.0.0.1:3000/wissensstadt',
		reuseExistingServer: !process.env.CI,
	},
	use: {
		baseURL: 'http://127.0.0.1:3000',
	},
})
