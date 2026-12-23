import { describe, expect, it } from 'vitest'

import {
	extractBodyImages,
	extractRelativeImages,
	resolveBodyAssetPath,
	validateViertelTeaserReferences,
} from './body'
import { ContentValidationError } from './errors'

describe('validateViertelTeaserReferences', () => {
	const viertel = [
		{ id: 'wissensstadt/stadt/annaeherung', draft: false },
		{ id: 'wissensstadt/stadt/zukunft', draft: false },
		{ id: 'wissensstadt/stadt/entwurf', draft: true },
	]
	const idee = { file: 'wissensstadt/idee/index.mdx', draft: false }
	function production(document: { readonly draft: boolean }) {
		return !document.draft
	}

	it('passes every <ViertelTeaser id> that matches the Viertel list', () => {
		const body = `Text.\n\n<ViertelTeaser id="wissensstadt/stadt/annaeherung" />\n\n<ViertelTeaser id='wissensstadt/stadt/zukunft' />`
		expect(() => validateViertelTeaserReferences(idee, body, viertel, production)).not.toThrow()
	})

	it('ignores prose that merely mentions the component name', () => {
		const body = 'Der ViertelTeaser zeigt ein Viertel.'
		expect(() => validateViertelTeaserReferences(idee, body, viertel, production)).not.toThrow()
	})

	it('fails on an unknown ID, naming the file and the ID', () => {
		const body = '<ViertelTeaser id="wissensstadt/stadt/nichtvorhanden" />'

		expect.assertions(4)
		try {
			validateViertelTeaserReferences(idee, body, viertel, production)
		} catch (error) {
			expect(error).toBeInstanceOf(ContentValidationError)
			const validationError = error as ContentValidationError
			expect(validationError.file).toBe('wissensstadt/idee/index.mdx')
			expect(validationError.field).toBe('ViertelTeaser.id')
			expect(validationError.reason).toMatch(/unknown ID: wissensstadt\/stadt\/nichtvorhanden/)
		}
	})
})

describe('validateViertelTeaserReferences and Drafts', () => {
	const viertel = [{ id: 'wissensstadt/stadt/entwurf', draft: true }]
	const body = '<ViertelTeaser id="wissensstadt/stadt/entwurf" />'

	it('fails a published body naming a Draft Viertel, naming the body file and the Draft', () => {
		expect.assertions(3)
		try {
			validateViertelTeaserReferences(
				{ file: 'wissensstadt/idee/index.mdx', draft: false },
				body,
				viertel,
				(document) => !document.draft,
			)
		} catch (error) {
			const validationError = error as ContentValidationError
			expect(validationError.file).toBe('wissensstadt/idee/index.mdx')
			expect(validationError.field).toBe('ViertelTeaser.id')
			expect(validationError.reason).toContain('wissensstadt/stadt/entwurf/index.mdx')
		}
	})

	it('allows a Draft body to name a Draft Viertel', () => {
		expect(() =>
			validateViertelTeaserReferences(
				{ file: 'wissensstadt/idee/index.mdx', draft: true },
				body,
				viertel,
				(document) => !document.draft,
			),
		).not.toThrow()
	})

	it('allows any body to name a Draft Viertel when Drafts are visible', () => {
		expect(() =>
			validateViertelTeaserReferences(
				{ file: 'wissensstadt/idee/index.mdx', draft: false },
				body,
				viertel,
				() => true,
			),
		).not.toThrow()
	})
})

describe('extractRelativeImages', () => {
	it('collects a relative markdown image path', () => {
		expect(extractRelativeImages('Text ![Alt](./foto.jpg) mehr Text')).toEqual(['./foto.jpg'])
	})

	it('ignores an absolute path, an external URL and a data URI', () => {
		const body = [
			'![Alt](/foto.jpg)',
			'![Alt](https://example.com/foto.jpg)',
			'![Alt](data:image/png;base64,AAAA)',
		].join('\n')
		expect(extractRelativeImages(body)).toEqual([])
	})

	it('collects more than one relative image, in order', () => {
		const body = '![Eins](eins.jpg) und ![Zwei](./unterordner/zwei.jpg)'
		expect(extractRelativeImages(body)).toEqual(['eins.jpg', './unterordner/zwei.jpg'])
	})

	it('collects a relative image path that carries a title, without the title', () => {
		const body = `![Alt](./foto.jpg "Ein Titel")`
		expect(extractRelativeImages(body)).toEqual(['./foto.jpg'])
	})
})

describe('extractBodyImages', () => {
	it('collects each image’s alt text alongside its path, in order', () => {
		const body = '![Eins](eins.jpg) und ![](./zwei.jpg "Ein Titel")'
		expect(extractBodyImages(body)).toEqual([
			{ alt: 'Eins', src: 'eins.jpg' },
			{ alt: '', src: './zwei.jpg' },
		])
	})
})

describe('resolveBodyAssetPath', () => {
	it("resolves against the document's own folder", () => {
		expect(resolveBodyAssetPath('wissensstadt/idee', './foto.jpg')).toBe(
			'wissensstadt/idee/foto.jpg',
		)
		expect(resolveBodyAssetPath('wissensstadt/stadt/annaeherung', 'unterordner/foto.jpg')).toBe(
			'wissensstadt/stadt/annaeherung/unterordner/foto.jpg',
		)
	})

	it('resolves the root Seite against the content directory itself', () => {
		expect(resolveBodyAssetPath('', 'foto.jpg')).toBe('foto.jpg')
	})
})
