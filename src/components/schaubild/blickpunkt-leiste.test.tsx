import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { BlickpunktLeiste } from './blickpunkt-leiste'

function handleChange() {}

function render(current?: number, visited: number[] = []) {
	const html = renderToStaticMarkup(
		<BlickpunktLeiste
			titles={['Der Weg', 'Das Beet']}
			current={current}
			visited={new Set(visited)}
			onBlickpunktChange={handleChange}
		/>,
	)
	return [...html.matchAll(/<button[^>]*>[^<]*/g)].map(([button]) => button)
}

describe('BlickpunktLeiste', () => {
	it('starts at the introduction, followed by every Blickpunkt', () => {
		const buttons = render()

		expect(buttons.map((button) => button.split('>')[1])).toEqual(['Einleitung', '1', '2'])
		expect(buttons.map((button) => button.includes('aria-current="step"'))).toEqual([
			true,
			false,
			false,
		])
		expect(buttons[2]).toContain('aria-label="Blickpunkt 2: Das Beet"')
	})

	it('marks the current one and says which were visited', () => {
		const buttons = render(2, [1, 2])

		expect(buttons[0]).not.toContain('aria-current')
		expect(buttons[1]).toContain('aria-label="Blickpunkt 1, besucht: Der Weg"')
		expect(buttons[1]).toContain('data-visited')
		expect(buttons[2]).toContain('aria-current="step"')
	})
})
