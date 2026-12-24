import { describe, expect, it } from 'vitest'

import { renderBody } from '@/components/teil/__fixtures__/render-body'

describe('openPictures', () => {
	it.each([
		['a header cell', '<tr><th>![Eins](./1.png)</th><td>Text</td></tr>'],
		['a list in a cell', '<tr>\n<td>\n\n- ![Eins](./1.png)\n\n</td>\n<td>Text</td>\n</tr>'],
	])('gives a picture in %s its button', (_, row) => {
		const html = renderBody(`<Matrix>\n${row}\n</Matrix>\n`)

		expect(html.match(/data-slot="vollbild-oeffnen"/g)).toHaveLength(1)
	})
})
