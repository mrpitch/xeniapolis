import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { Teil } from '@/lib/content'

import { Weiterlesen } from './weiterlesen'

const teil: Teil = {
	id: 'werk/teil',
	url: '/werk/teil',
	title: 'Der Titel',
	description: '',
	body: '',
	draft: false,
	rolle: 'teil',
	zustand: 'vollstaendig',
	werkId: 'werk',
	number: '7',
	wordCount: 0,
	readingTimeMinutes: 1,
	gapCount: 0,
	outline: [],
	hasOpeningGap: false,
}

describe('Weiterlesen', () => {
	it('links a Teil with its number and its title', () => {
		const html = renderToStaticMarkup(<Weiterlesen teile={[teil]} />)

		expect(html).toContain('href="/werk/teil"')
		expect(html).toContain('Teil 7')
		expect(html).toContain('Der Titel')
	})

	it('names a Teil without a number once', () => {
		const html = renderToStaticMarkup(
			<Weiterlesen teile={[{ ...teil, rolle: 'anhang', number: undefined }]} />,
		)

		expect(html.match(/Der Titel/g)).toHaveLength(1)
	})
})
