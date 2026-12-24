import { afterEach, describe, expect, it, vi } from 'vitest'

import { jumpFromPlace, jumpWithinPage, rememberPlace, returnToPlace } from './reading-place'

// A page with one history entry per call of pushState, scrolled to 700.
function stubPage(href: string) {
	const entries: unknown[] = [{ router: 'tree' }]
	const page = {
		entries,
		details: { open: false },
		scrollTo: vi.fn(),
		scrollIntoView: vi.fn(),
		preventDefault: vi.fn(),
	}
	vi.stubGlobal('window', {
		location: {
			href,
			get hash() {
				return new URL(this.href).hash
			},
			// The browser adds an entry without a state.
			set hash(hash: string) {
				this.href = new URL(hash, this.href).href
				entries.push(null)
			},
		},
		scrollY: 700,
		scrollTo: page.scrollTo,
		history: {
			get state() {
				return entries.at(-1)
			},
			pushState: (state: unknown) => entries.push(state),
			// The router keeps its state in the entry when it is given none.
			replaceState: (state: unknown) => entries.splice(-1, 1, state ?? entries.at(-1)),
		},
	})
	vi.stubGlobal('document', {
		getElementById: (id: string) =>
			id === 'eins' ? { scrollIntoView: page.scrollIntoView, closest: () => page.details } : null,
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

	it('lets the browser jump within the page and gives the entry the state of the router', () => {
		const page = stubPage('https://example.org/teil')
		jumpWithinPage('#zwei', page)

		expect(page.preventDefault).toHaveBeenCalledOnce()
		expect(window.location.href).toBe('https://example.org/teil#zwei')
		expect(page.entries).toEqual([{ router: 'tree', readingPlace: 700 }, { router: 'tree' }])
	})

	it('jumps within the page again when the address already names the place', () => {
		const page = stubPage('https://example.org/teil#eins')
		jumpWithinPage('#eins', page)

		expect(page.details.open).toBe(true)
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
