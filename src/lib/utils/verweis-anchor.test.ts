import { expect, it } from 'vitest'

import { verweisAnchor } from './verweis-anchor'

it.each(['weichenstellung', 'führung', 'größe'])(
	'is what the browser gives back as the fragment: %s',
	(key) => {
		const url = new URL(`https://example.org/plan#${verweisAnchor(key)}`)
		expect(url.hash).toBe(`#${verweisAnchor(key)}`)
		expect(new URL(`https://example.org/plan#verweis-${key}`).hash).toBe(url.hash)
	},
)
