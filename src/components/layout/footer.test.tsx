import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Footer } from './footer'
import { Wortmarke } from './wortmarke'

const repositoryUrl = 'https://github.com/example/example'

function render() {
	return renderToStaticMarkup(
		<Footer
			wortmarke={<Wortmarke name="Testname" tagline="Test-Tagline" homeUrl="/" />}
			copyright="© Test"
			repositoryUrl={repositoryUrl}
			columns={[
				{
					label: 'Erste Spalte',
					links: [
						{ url: '/eins', label: 'Eins' },
						{ url: '/zwei', label: 'Zwei' },
					],
				},
				{ label: 'Zweite Spalte', links: [{ url: '/drei', label: 'Drei' }] },
			]}
		/>,
	)
}

describe('Footer', () => {
	it('shows each column with its label, naming the list, and its links in order', () => {
		const columns = render().split('data-slot="footer-column"').slice(1)

		expect(columns).toHaveLength(2)
		for (const [index, label] of ['Erste Spalte', 'Zweite Spalte'].entries()) {
			const id = new RegExp(`<p id="([^"]*)"[^>]*>${label}</p>`).exec(columns[index])?.[1]
			expect(columns[index]).toContain(`aria-labelledby="${id}"`)
		}
		expect(columns[0].indexOf('href="/eins"')).toBeGreaterThan(-1)
		expect(columns[0].indexOf('href="/zwei"')).toBeGreaterThan(columns[0].indexOf('href="/eins"'))
		expect(columns[1]).toContain('href="/drei"')
	})

	it('shows the copyright line and the repository as "GitHub", opening in a new tab', () => {
		const html = render()
		const link = new RegExp(`<a[^>]*href="${repositoryUrl}"[^>]*>GitHub</a>`).exec(html)?.[0]

		expect(html).toContain('© Test')
		expect(link).toContain('target="_blank"')
		expect(link).toContain('rel="noopener noreferrer"')
	})
})
