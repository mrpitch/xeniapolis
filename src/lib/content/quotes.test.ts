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
		expect(cutQuotes('teil/index.mdx', BODY, openings)).toEqual({ quotes })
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
		expect(cutQuotes('teil/index.mdx', body, openings)).toEqual({ quotes })
	})

	it('takes no opening from the middle of a sentence with a gap', () => {
		expect(
			cutQuotes('teil/index.mdx', 'Erster Satz und <Luecke /> hier weiter.', ['hier weiter']),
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
		expect(cutQuotes('teil/index.mdx', BODY, openings)).toEqual({
			problem: { index, reason: expect.stringMatching(reason) },
		})
	})
})
