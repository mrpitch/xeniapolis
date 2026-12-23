import { describe, expect, it } from 'vitest'

import { extractOutline, extractToc } from './toc'

const FILE = 'text/index.mdx'

function ids(body: string) {
	return extractOutline(FILE, body).map(({ id }) => id)
}

describe('extractOutline', () => {
	it("keeps an equal heading's counter away from a heading that has the same slug", () => {
		expect(ids('## Teil\n\n## Teil\n\n### Teil 2\n')).toEqual(['teil', 'teil-2', 'teil-2-2'])
		expect(ids('## Teil\n\n## Teil 2\n\n## Teil\n')).toEqual(['teil', 'teil-2', 'teil-3'])
	})

	it('reads only H2 and H3, and nothing inside a code block or a comment', () => {
		const body = '# Eins\n\n#### Vier\n\n~~~\n## Code\n~~~\n\n{/*\n## Notiz\n*/}\n\n### Drei\n'

		expect(ids(body)).toEqual(['drei'])
	})

	it('lists an underlined heading, and one in a quote, like the page renders them', () => {
		expect(ids('Eins\n---\n\n> ## Zwei\n')).toEqual(['eins', 'zwei'])
	})

	it('shows the heading without its inline markdown', () => {
		const [heading] = extractOutline(FILE, '## 1\\. Von *Xenia* und [Vita](/ziel) <Luecke />\n')

		expect(heading.title).toBe('1. Von Xenia und Vita')
	})
})

describe('extractOutline: gaps', () => {
	it('marks the last heading before a gap, or the one it stands in', () => {
		const body =
			'<Luecke />\n\n## Eins\n\n### Darunter\n\nText <Luecke /> weiter.\n\n## Zwei\n\nText.\n\n## Drei <Luecke />\n'

		expect(extractOutline(FILE, body).map(({ title, hasGap }) => [title, hasGap])).toEqual([
			['Eins', false],
			['Darunter', true],
			['Zwei', false],
			['Drei', true],
		])
	})

	it('marks the heading before a missing picture, not before one that is there', () => {
		const body =
			'## Eins\n\n<Abbildung unterschrift="Fehlt" />\n\n## Zwei\n\n<Abbildung>\n![Alt](./b.png)\n</Abbildung>\n'

		expect(extractOutline(FILE, body).map(({ hasGap }) => hasGap)).toEqual([true, false])
	})
})

describe('extractToc', () => {
	it('lists the H2 headings alone', () => {
		expect(extractToc(FILE, '## Eins\n\n### Darunter\n\n## Zwei\n')).toEqual([
			{ id: 'eins', title: 'Eins' },
			{ id: 'zwei', title: 'Zwei' },
		])
	})
})
