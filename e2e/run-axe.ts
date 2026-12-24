import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

import type { Page } from 'playwright/test'

const axeSource = readFileSync(
	createRequire(import.meta.url).resolve('axe-core/axe.min.js'),
	'utf8',
)

type AxeViolation = {
	id: string
	impact: string | null
	help: string
	nodes: { target: unknown }[]
}
interface AxeApi {
	run: (context: unknown, options: unknown) => Promise<{ violations: AxeViolation[] }>
}

// Scans the open dialog, or the part of the page that `selector` names ('html' for all of it), for
// WCAG 2.x A/AA and best-practice violations. axe-core is injected as a script so it needs no
// Playwright wrapper package. The page behind a modal dialog is inert, so the dialog is the default.
export async function runAxe(page: Page, selector = '[role="dialog"]'): Promise<AxeViolation[]> {
	await page.evaluate(axeSource)
	return page.evaluate(async (scope) => {
		const axe = (window as unknown as { axe: AxeApi }).axe
		const result = await axe.run(
			{ include: [[scope]] },
			{
				runOnly: {
					type: 'tag',
					values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
				},
			},
		)
		return result.violations.map(({ id, impact, help, nodes }) => ({
			id,
			impact,
			help,
			nodes: nodes.map(({ target }) => ({ target })),
		}))
	}, selector)
}
