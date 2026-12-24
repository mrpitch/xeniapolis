// The TypeScript glob, the MDX glob and the catch-all negation never overlap, so no two tasks
// write the same file at once.
const config = {
	'*.{ts,tsx,mts,cts}': [
		// --no-warn-ignored keeps files ESLint ignores, such as the CDK subproject from #4, from
		// failing the commit with an "ignored file" warning.
		'eslint --fix --max-warnings 0 --no-warn-ignored',
		'prettier --write',
		// A function, so lint-staged passes no file names. Given file names, tsc ignores
		// tsconfig.json. The typecheck runs once per commit.
		() => 'pnpm typecheck',
	],
	// Every staged .mdx, content and fixtures alike (content-layer.md): Prettier excludes
	// *.mdx (.prettierignore), so ESLint and cspell are its only pre-commit checks.
	// The source texts under docs/reference/xeniapolis-source/ are verbatim copies, old spelling
	// included (issue #241), so cspell skips them; `pnpm spellcheck` doesn't cover them either.
	// `cspell.json` leaves the Werke out, so a commit of nothing else gives cspell no file to check.
	'*.mdx': (files) => {
		const checked = files.filter((file) => !file.includes('docs/reference/xeniapolis-source/'))
		if (checked.length === 0) return []
		const args = checked.map((file) => JSON.stringify(file)).join(' ')
		return [
			`eslint --fix --max-warnings 0 --no-warn-ignored ${args}`,
			`cspell --no-progress --no-must-find-files ${args}`,
		]
	},
	// Content graph inputs (About the architecture): content itself, plus the meta.json, Menus
	// and site data the loader will read alongside it as the Wissensstadt content types arrive.
	// A function, so content:check runs once per commit against the real content directory,
	// rather than once per staged file.
	'{src/content/**,src/lib/content/**,**/meta.json}': () => 'pnpm content:check',
	// Docs frontmatter contract and markdown lint (#45). Two functions, not file args: markdownlint-cli2
	// unions its own config's globs with any path it's given, so passing just the staged files wouldn't
	// narrow its scope anyway, and docs:check always validates the whole docs/ tree, like content:check.
	'{docs/**/*.md,README.md,AGENTS.md,CLAUDE.md}': [() => 'pnpm docs:lint', () => 'pnpm docs:check'],
	'!(*.ts|*.tsx|*.mts|*.cts|*.mdx)': 'prettier --write --ignore-unknown',
}

export default config
