import { afterEach, describe, expect, it, vi } from 'vitest'

import { jumpFromPlace, rememberPlace, returnToPlace } from './reading-place'

// A page with one history entry per call of pushState, scrolled to 700.
function stubPage(href: string) {
	const entries: unknown[] = [{ router: 'tree' }]
	const page = { entries, scrollTo: vi.fn(), scrollIntoView: vi.fn(), preventDefault: vi.fn() }
	vi.stubGlobal('window', {
		location: { href },
		scrollY: 700,
		scrollTo: page.scrollTo,
		history: {
			get state() {
				return entries.at(-1)
			},
			pushState: (state: unknown) => entries.push(state),
			replaceState: (state: unknown) => entries.splice(-1, 1, state),
		},
	})
	vi.stubGlobal('document', {
		getElementById: (id: string) =>
			id === 'eins' ? { scrollIntoView: page.scrollIntoView } : null,
	})
	return page
}

afterEach(() => vi.unstubAllGlobals())

// In a browser: e2e/fixture-build/klebende-leiste.spec.ts.
describe('reading place', () => {
	it('returns once to the place it remembered and keeps the state of the router', () => {
		const page = stubPage('https://example.org/teil')
		rememberPlace()
		expect(page.entries).toEqual([{ router: 'tree', readingPlace: 700 }])

		returnToPlace()
		returnToPlace()

		expect(page.scrollTo).toHaveBeenCalledExactlyOnceWith(0, 700)
		expect(page.entries).toEqual([{ router: 'tree' }])
	})

	it('leaves a jump to another address to the router', () => {
		const page = stubPage('https://example.org/teil#eins')
		jumpFromPlace('/teil#zwei', page)

		expect(page.preventDefault).not.toHaveBeenCalled()
		expect(page.entries).toEqual([{ router: 'tree', readingPlace: 700 }])
	})

	it('jumps itself to the heading the address already names', () => {
		const page = stubPage('https://example.org/teil#eins')
		jumpFromPlace('/teil#eins', page)

		expect(page.preventDefault).toHaveBeenCalledOnce()
		expect(page.entries).toEqual([{ router: 'tree', readingPlace: 700 }, { router: 'tree' }])
		expect(page.scrollIntoView).toHaveBeenCalledOnce()
	})

	it('jumps to the top of the page when the address has no hash', () => {
		const page = stubPage('https://example.org/teil')
		jumpFromPlace('/teil', page)

		expect(page.entries).toHaveLength(2)
		expect(page.scrollTo).toHaveBeenCalledWith(0, 0)
	})
})
