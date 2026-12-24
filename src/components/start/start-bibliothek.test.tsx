import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { Aufsatz, Werk } from '@/lib/content'

import { StartBibliothek } from './start-bibliothek'

const werk = { id: 'w', title: 'Ein Werk' } as Werk

function render(jahr?: number) {
	const document = {
		id: 'a',
		url: '/ein-aufsatz',
		title: 'Ein Aufsatz',
		werkId: werk.id,
		jahr,
	} as Aufsatz
	return renderToStaticMarkup(
		<StartBibliothek
			entries={[{ nummer: 1, kind: 'aufsatz', document }]}
			viertelById={new Map()}
			werkById={new Map([[werk.id, werk]])}
			bibliothekUrl={undefined}
			aufsaetzeCount={1}
			mosaikBausteineCount={0}
		/>,
	)
}

describe('StartBibliothek', () => {
	it('names the Werk of an Aufsatz without a Viertel, with its year if it has one', () => {
		expect(render(1995)).toContain('>Ein Werk · 1995<')
		expect(render()).toContain('>Ein Werk<')
	})
})
