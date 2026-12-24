import { describe, expect, it } from 'vitest'

import { documentMetadata } from './document-metadata'

const document = { title: 'Idee', description: 'Worum es geht', url: '/wissensstadt/idee' }

describe('documentMetadata', () => {
	it('sets the canonical URL and the Open Graph tags from the document', () => {
		expect(documentMetadata(document, 'Xenia')).toEqual({
			title: 'Idee',
			description: 'Worum es geht',
			alternates: { canonical: '/wissensstadt/idee' },
			openGraph: {
				type: 'website',
				title: 'Idee',
				description: 'Worum es geht',
				url: '/wissensstadt/idee',
				siteName: 'Xenia',
				locale: 'de_DE',
			},
		})
	})

	it("uses a configured locale's own tag for a prefixed page", () => {
		expect(
			documentMetadata({ ...document, url: '/xx/wissensstadt/idee' }, 'Xenia', 'xx').openGraph,
		).toMatchObject({
			url: '/xx/wissensstadt/idee',
			locale: 'xx',
		})
	})

	it('names the site once in the title of a page called like the site', () => {
		const landingpage = { title: 'Xenia', description: 'Worum es geht', url: '/' }

		expect(documentMetadata(landingpage, 'Xenia').title).toEqual({ absolute: 'Xenia' })
	})
})
