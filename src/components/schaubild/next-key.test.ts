import { expect, it } from 'vitest'

import { nextKey } from './next-key'

it.each<[string, string[], string | undefined, string | undefined]>([
	['the first one of a word', ['9', '11', '13'], undefined, '9'],
	['the one after the chosen one', ['9', '11', '13'], '9', '11'],
	['none after the last one', ['9', '11', '13'], '13', undefined],
	['none after the only one', ['9'], '9', undefined],
	['the first one after that of another word', ['9', '11'], 'agora', '9'],
])('chooses %s', (_name, keys, chosen, next) => {
	expect(nextKey(keys, chosen)).toBe(next)
})
