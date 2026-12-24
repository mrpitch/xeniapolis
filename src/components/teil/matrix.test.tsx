import { describe, expect, it } from 'vitest'

import { renderBody, visibleText } from '@/components/teil/__fixtures__/render-body'

describe('Matrix', () => {
	it('keeps the title, the merged cells and the original spelling', () => {
		const html = renderBody(
			'<Matrix titel="Tabelle 5-14 Bionische Ansatz">\n<tr><td>Phantasie</td><td>Muß *sein*</td></tr>\n<tr><td colSpan={2}>Prozeß</td></tr>\n</Matrix>\n',
		)

		expect(visibleText(html)).toBe('Tabelle 5-14 Bionische Ansatz Phantasie Muß sein Prozeß')
		expect(html).toContain('<td colSpan="2">Prozeß</td>')
	})

	it('has no header cell unless the source marks one', () => {
		expect(renderBody('<Matrix>\n<tr><td>Eins</td></tr>\n</Matrix>\n')).not.toMatch(/<th\b/)

		const html = renderBody(
			'<Matrix>\n<tr><th>Kopf</th><td>Wert</td></tr>\n<tr><td>Eins</td><td>Zwei</td></tr>\n</Matrix>\n',
		)
		expect(html.match(/<th\b/g)).toHaveLength(1)
	})

	it('ends each header cell with a space, so the search index keeps its words apart', () => {
		const html = renderBody(
			'<Matrix>\n<tr><th>Kopf</th><th rowSpan={2}>*Fuß*</th></tr>\n</Matrix>\n',
		)

		expect(html).toContain('<th>Kopf </th><th rowSpan="2"><em>Fuß</em> </th>')
	})

	it('becomes a picture grid when it only arranges pictures', () => {
		const html = renderBody(
			'<Matrix titel="Die Aggregate">\n<tr><td>![Eins](./1.png)</td><td>![Zwei](./2.png)</td></tr>\n<tr>\n<td>\n\n<Abbildung unterschrift="Dritte">\n![Drei](./3.png)\n</Abbildung>\n\n</td>\n<td></td>\n</tr>\n</Matrix>\n',
		)

		expect(html).toContain('data-slot="bildraster"')
		expect(html).not.toContain('<table')
		expect(html.match(/alt="[^"]+"/g)).toEqual(['alt="Eins"', 'alt="Zwei"', 'alt="Drei"'])
		expect(html.match(/<figure\b[^>]*data-slot="abbildung"/g)).toHaveLength(3)
		expect(visibleText(html)).toBe('Die Aggregate Vergrößern Vergrößern Dritte Vergrößern')
	})

	it.each([
		['text beside the pictures', '<tr><td>![Eins](./1.png)</td><td>Text</td></tr>'],
		['a picture in a header cell', '<tr><th>![Eins](./1.png)</th></tr>'],
		['no picture at all', '<tr><td></td></tr>'],
	])('stays a table with %s', (_, row) => {
		const html = renderBody(`<Matrix>\n${row}\n</Matrix>\n`)

		expect(html).toContain('<table')
		expect(html).not.toContain('data-slot="bildraster"')
	})

	it('drops the rows and columns that only spaced the source layout', () => {
		const html = renderBody(
			'<Matrix>\n<tr><td></td><td></td><td></td></tr>\n<tr><td>Eins</td><td></td><td>Zwei</td></tr>\n<tr><td></td><td></td><td></td></tr>\n</Matrix>\n',
		)

		expect(html).toContain('<tbody><tr><td>Eins</td><td>Zwei</td></tr></tbody>')
	})

	it('shortens the cells that span a dropped row or column', () => {
		const html = renderBody(
			'<Matrix>\n<tr><td rowSpan={3}>Lang</td><td colSpan={3}>Breit</td></tr>\n<tr><td></td><td></td><td></td></tr>\n<tr><td>Eins</td><td></td><td>Zwei</td></tr>\n</Matrix>\n',
		)

		expect(html).toContain(
			'<tbody><tr><td rowSpan="2">Lang</td><td colSpan="2">Breit</td></tr><tr><td>Eins</td><td>Zwei</td></tr></tbody>',
		)
	})

	it('keeps an empty cell in a row and column that hold something', () => {
		const html = renderBody(
			'<Matrix>\n<tr><td>Eins</td><td>Zwei</td></tr>\n<tr><td>Drei</td><td></td></tr>\n</Matrix>\n',
		)

		expect(html).toContain('<tr><td>Drei</td><td></td></tr>')
	})

	it('lets a picture beside text be opened at full screen', () => {
		const html = renderBody(
			'<Matrix>\n<tr><td>![Eins](./1.png)</td><td>Text ![Zwei](./2.png)</td></tr>\n<tr>\n<td>\n\n<Abbildung>\n![Drei](./3.png)\n</Abbildung>\n\n</td></tr>\n</Matrix>\n',
		)

		expect(html).toContain('<table')
		expect(html.match(/data-slot="vollbild-oeffnen"/g)).toHaveLength(3)
		expect(html.match(/<img\b/g)).toHaveLength(3)
	})
})
