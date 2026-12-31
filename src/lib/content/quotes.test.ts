import { describe, expect, it } from 'vitest'

import { GAP_MARK } from '@/lib/schaubild'

import { cutQuotes } from './quotes'

const BODY = `
Vor dem Anfang steht ein Satz.

Der „erste“ Satz öffnet. Der zweite Satz folgt! Der dritte fragt? „Der vierte“ zitiert.

<Abbildung unterschrift="Der Plan">
![Ein Satz im Bild. Der zweite Satz im Bild.](./bild.svg)
</Abbildung>

Ein Absatz<Fussnote>Der zweite Satz der Fußnote.</Fussnote> mit
Umbruch. *Es wird angestrebt, dass er endet.*

- Ein Punkt der Liste.

<Matrix>
<tr><td>Eine Zelle.</td></tr>
</Matrix>

*Der letzte Satz.*

## Das Ende

Nach dem Ende. Doppelt gesagt. Doppelt gesagt.
`

function quotesOf(body: string, openings: string[], title = '') {
	const cut = cutQuotes('teil/index.mdx', body, openings, title)
	if ('problem' in cut) throw new Error(cut.problem.reason)
	return cut.quotes
}

function saetzeOf(body: string, openings: string[]) {
	return quotesOf(body, openings).map(({ saetze }) => saetze)
}

describe('cutQuotes (issue #368)', () => {
	it.each<[name: string, openings: string[], quotes: string[][]]>([
		[
			'cuts inside a paragraph, from one opening to the next',
			['Der „erste“', 'Der zweite', 'Der dritte fragt?', '„Der vierte“'],
			[
				['Der „erste“ Satz öffnet.'],
				['Der zweite Satz folgt!'],
				['Der dritte fragt?'],
				[
					'„Der vierte“ zitiert.',
					'Ein Absatz mit Umbruch. Es wird angestrebt, dass er endet.',
					'Ein Punkt der Liste.',
					'Der letzte Satz.',
				],
			],
		],
		[
			'keeps the paragraphs apart and leaves out pictures, tables and footnotes',
			['Der dritte', 'Es wird angestrebt'],
			[
				['Der dritte fragt? „Der vierte“ zitiert.', 'Ein Absatz mit Umbruch.'],
				['Es wird angestrebt, dass er endet.', 'Ein Punkt der Liste.', 'Der letzte Satz.'],
			],
		],
		['ends the last one with its section', ['Der letzte'], [['Der letzte Satz.']]],
		[
			'reaches over a heading to the next opening, without the heading',
			['Der letzte', 'Nach dem Ende'],
			[['Der letzte Satz.'], ['Nach dem Ende. Doppelt gesagt. Doppelt gesagt.']],
		],
		[
			'finds words over a line break of the source',
			['Ein Absatz mit Umbruch', 'Der letzte'],
			[
				['Ein Absatz mit Umbruch. Es wird angestrebt, dass er endet.', 'Ein Punkt der Liste.'],
				['Der letzte Satz.'],
			],
		],
		['has nothing without an opening', [], []],
	])('%s', (_name, openings, quotes) => {
		expect(saetzeOf(BODY, openings)).toEqual(quotes)
	})

	it.each<[name: string, body: string, openings: string[], quotes: string[][]]>([
		[
			'inside a sentence',
			'Erster Satz und <Luecke /> hier. Zweiter Satz.',
			['Erster Satz', 'Zweiter'],
			[[`Erster Satz und ${GAP_MARK} hier.`], ['Zweiter Satz.']],
		],
		[
			'inside emphasis',
			'Ein *Satz mit <Luecke />* Ende.',
			['Ein Satz'],
			[[`Ein Satz mit ${GAP_MARK} Ende.`]],
		],
		[
			'on a line of its own',
			'Erster Satz.\n\n<Luecke />\n\nZweiter Satz.',
			['Erster'],
			[['Erster Satz.', GAP_MARK, 'Zweiter Satz.']],
		],
		[
			'before an opening, at the end of the quote before',
			'Erster Satz.\n\n<Luecke /> Zweiter Satz.',
			['Erster', 'Zweiter'],
			[['Erster Satz.', GAP_MARK], ['Zweiter Satz.']],
		],
		[
			'after a sentence, before an opening in the same paragraph',
			'Erster Satz. <Luecke /> Zweiter Satz.',
			['Erster', 'Zweiter'],
			[[`Erster Satz. ${GAP_MARK}`], ['Zweiter Satz.']],
		],
		[
			'at the end of the section',
			'Erster Satz.\n\n<Luecke />\n\n## Danach\n\n<Luecke />',
			['Erster'],
			[['Erster Satz.', GAP_MARK]],
		],
	])('marks a gap of the manuscript %s', (_name, body, openings, quotes) => {
		expect(saetzeOf(body, openings)).toEqual(quotes)
	})

	it('names the nearest heading with an anchor above each opening', () => {
		const body = 'Davor.\n\n## Eins\n\nDarin.\n\n### Eins\n\n#### Tiefer\n\nDarunter. Am Ende.'

		expect(
			quotesOf(body, ['Davor', 'Darin', 'Darunter', 'Am']).map(({ ueberschrift }) => [
				ueberschrift?.id,
				ueberschrift?.title,
			]),
		).toEqual([
			[undefined, undefined],
			['eins', 'Eins'],
			['eins-2', 'Eins'],
			['eins-2', 'Eins'],
		])
	})

	it.each<[name: string, body: string, opening: string, words?: string]>([
		['the words of the opening', 'Hier ist er. Der Weg endet.', 'Der  Weg', 'Der Weg'],
		[
			'more words after a sentence that has them in its middle',
			'Dort liegt der Weg im Park. Der Weg im Wald endet.',
			'Der Weg',
			'Der Weg im Wald',
		],
		[
			'more words after a heading that has them',
			'## Der Weg\n\nDer Weg endet.',
			'Der Weg',
			'Der Weg endet.',
		],
		['no more words for a later place', 'Der Weg endet. Dort liegt der Weg.', 'Der Weg', 'Der Weg'],
		[
			'the words before a line break, which the page has no space for',
			'Der große<br />Weg im Wald endet.',
			'Der große Weg',
			'Der große',
		],
		[
			'the words before the number of a footnote',
			'Hier. Der *große<Fussnote>Eine Fußnote.</Fussnote>* Weg endet.',
			'Der große Weg',
			'Der große',
		],
		[
			'the words between two of several footnotes',
			'Eins<Fussnote>x</Fussnote>, zwei<Fussnote>x</Fussnote>, acht.<Fussnote>x</Fussnote> Der Weg<Fussnote>x</Fussnote>, lang.',
			'Der Weg, lang',
			'Der Weg',
		],
		[
			'more words than a later heading, which the tree of the Teil has before the text',
			'Der Weg endet.\n\n## Der Weg',
			'Der Weg',
			'Der Weg endet.',
		],
		[
			'more words than a caption and a table above it',
			'<Abbildung unterschrift="Der Weg im Park">\n![Bild](./b.svg)\n</Abbildung>\n\n<Matrix>\n<tr><td>Der Weg endet</td></tr>\n</Matrix>\n\nDer Weg endet hier.',
			'Der Weg',
			'Der Weg endet hier.',
		],
		[
			'more words than the title of a Kasten',
			'<Kasten titel="Der Weg">\nHier steht er.\n</Kasten>\n\nDer Weg endet.',
			'Der Weg',
			'Der Weg endet.',
		],
		[
			'more words than the title of a table',
			'<Matrix titel="Der Weg">\n<tr><td>Eine Zelle</td></tr>\n</Matrix>\n\nDer Weg endet.',
			'Der Weg',
			'Der Weg endet.',
		],
		[
			'more words than one that differs in its umlaut only',
			'Er war schon da. Schön ist der Weg.',
			'Schön',
			'Schön ist',
		],
		[
			'nothing where a gap follows words that stand earlier',
			'Dort liegt der Weg. Der Weg <Luecke /> endet.',
			'Der Weg',
			undefined,
		],
	])('finds the sentence on the page by %s', (_name, body, opening, words) => {
		expect(quotesOf(body, [opening])[0].suchworte).toBe(words)
	})

	it('finds a sentence by more words than the title of the Teil has', () => {
		const [{ suchworte }] = quotesOf('Der Weg endet.', ['Der Weg'], 'Der Weg')
		expect(suchworte).toBe('Der Weg endet.')
	})

	it('takes no opening from the middle of a sentence with a gap', () => {
		expect(
			cutQuotes('teil/index.mdx', 'Erster Satz und <Luecke /> hier weiter.', ['hier weiter'], ''),
		).toEqual({ problem: { index: 0, reason: expect.stringMatching(/open no sentence/) } })
	})

	it.each<[name: string, openings: string[], index: number, reason: RegExp]>([
		['words that are nowhere', ['Der „erste“', 'Kein Satz'], 1, /open no sentence/],
		['words in the middle of a sentence', ['zweite Satz'], 0, /open no sentence/],
		['a word that is only begun', ['Der zwei'], 0, /open no sentence/],
		['words in a caption, a footnote or a table', ['Eine Zelle'], 0, /open no sentence/],
		['words that open several sentences', ['Doppelt gesagt'], 0, /open 2 sentences/],
		['an opening before the last one', ['Der dritte', 'Der zweite'], 1, /order of the text/],
		['the same opening twice', ['Der dritte', 'Der dritte'], 1, /order of the text/],
	])('rejects %s', (_name, openings, index, reason) => {
		expect(cutQuotes('teil/index.mdx', BODY, openings, '')).toEqual({
			problem: { index, reason: expect.stringMatching(reason) },
		})
	})
})
