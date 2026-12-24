// Turns the body of a prepared text into the body of a Teil or an Aufsatz
// (issue #334): the same words, written with the registered components
// (content-layer.md, "Text components of a manuscript").

export interface LineRange {
	// 1-based and inclusive, counted in the prepared source.
	readonly from: number
	readonly to: number
}

export interface Picture {
	// What the picture shows, for a source that gives it no alt text.
	readonly alt: string
}

export interface BodyOptions {
	// The picture to show for a path of the source, or undefined when none may be used.
	readonly picture: (path: string) => Picture | undefined
	readonly omit?: readonly LineRange[]
	// Old tables of contents inside the text, folded away as an <Uebersicht>.
	readonly overviews?: readonly LineRange[]
}

export interface BodyNote {
	readonly kind:
		| 'footnote-empty'
		| 'footnote-picture'
		| 'footnote-unmarked'
		| 'heading-raised'
		| 'picture-left-out'
		| 'picture-without-description'
	// The line of the source.
	readonly line: number
}

export interface ConvertedBody {
	readonly body: string
	readonly notes: BodyNote[]
}

interface Line {
	text: string
	readonly number: number
}

const IMAGE = /!\[((?:\\.|[^\]\\])*)\]\(([^)\s]+)\)/g
// The source often sets the word and the number in italics.
const CAPTION = /^\**(Abbildung|Abb\.)\s*\d/
const FOOTNOTE = /^<Fussnote n=\{(\d+)\}>(.*)<\/Fussnote>\s*$/
const TABLE_TAG = /^\s*<\/?(table|tbody)>\s*$/
const GAP_WITH_TITLE = /^<Luecke [^>]*titel="([^"]*)"[^>]*\/>\s*$/
const HEADING = /^(#{1,6}) /

const within = (ranges: readonly LineRange[], { number }: Line) =>
	ranges.some(({ from, to }) => number >= from && number <= to)

// A prop is plain text: emphasis goes, what was escaped stays.
function unescapeMarkdown(text: string): string {
	return text.replaceAll(/(?<!\\)\*/g, '').replaceAll(/\\([\\`*_[\]{}()#+\-.!<>])/g, '$1')
}

export function convertBody(source: string, options: BodyOptions): ConvertedBody {
	const notes: BodyNote[] = []
	const all = source.split('\n').map((text, index) => ({ text, number: index + 1 }))

	// null for a footnote that is left out: its mark goes without a note.
	const footnotes = new Map<string, string | null>()
	let inList = false
	const lines: Line[] = []
	for (const line of all) {
		if (line.text.trim() === '<Fussnoten>') inList = true
		else if (line.text.trim() === '</Fussnoten>') inList = false
		else if (inList) {
			const match = FOOTNOTE.exec(line.text)
			if (match && footnotes.has(match[1])) {
				throw new Error(`line ${line.number}: footnote ${match[1]} is listed twice`)
			}
			if (match) footnotes.set(match[1], within(options.omit ?? [], line) ? null : match[2])
			else if (line.text.trim()) throw new Error(`line ${line.number}: not a footnote of one line`)
		} else if (!within(options.omit ?? [], line) && !TABLE_TAG.test(line.text)) {
			lines.push({ ...line })
		}
	}

	const unused = new Set([...footnotes].filter(([, note]) => note?.trim()).map(([n]) => n))
	// A note whose mark sits in an omitted passage goes with it.
	for (const line of all.filter((line) => within(options.omit ?? [], line))) {
		for (const [, n] of line.text.matchAll(/<Fn n=\{(\d+)\}/g)) unused.delete(n)
	}

	// An <Uebersicht> around each old overview.
	for (const range of options.overviews ?? []) {
		const inside = lines.filter((line) => within([range], line))
		if (inside.length === 0) continue
		const first = lines.indexOf(inside[0])
		lines.splice(first + inside.length, 0, { text: '</Uebersicht>', number: range.to })
		lines.splice(first, 0, { text: '<Uebersicht>', number: range.from })
	}

	// Pictures: the alt text and whether they may be used at all.
	const picture = (path: string, alt: string, line: number): string | undefined => {
		const found = options.picture(path)
		if (!found) {
			notes.push({ kind: 'picture-left-out', line })
			return undefined
		}
		const description = alt.trim() || found.alt.trim().replaceAll(/[[\]]/g, '')
		if (!description) notes.push({ kind: 'picture-without-description', line })
		return `![${description || 'Abbildung'}](${path})`
	}

	const output: { text: string; number: number }[] = []
	const write = (number: number, ...texts: string[]) =>
		output.push(...texts.map((text) => ({ text, number })))
	// Pictures taken out of a footnote, waiting for the end of the block.
	let waiting: string[] = []
	const flush = (number: number) => {
		for (const image of waiting) write(number, '', '<Abbildung>', image, '</Abbildung>')
		waiting = []
	}

	for (let index = 0; index < lines.length; index++) {
		const { number } = lines[index]
		let { text } = lines[index]

		const alone = text.trim().match(IMAGE)
		if (alone?.length === 1 && alone[0] === text.trim()) {
			const [, alt, path] = [...text.trim().matchAll(IMAGE)][0]
			const image = picture(path, alt, number)
			let next = index + 1
			while (next < lines.length && !lines[next].text.trim()) next++
			const caption = lines[next]?.text ?? ''
			const isCaption =
				CAPTION.test(caption) && !caption.includes('<') && !lines[next + 1]?.text.trim()
			const prop = isCaption
				? ` unterschrift="${unescapeMarkdown(caption.trim()).replaceAll('"', '&quot;')}"`
				: ''
			if (isCaption) index = next
			if (image) write(number, `<Abbildung${prop}>`, image, '</Abbildung>')
			else write(number, `<Abbildung${prop} />`)
			continue
		}

		text = text.replaceAll(
			IMAGE,
			(_, alt: string, path: string) => picture(path, alt, number) ?? '',
		)
		text = text.replaceAll(/<Fn n=\{(\d+)\} \/>/g, (_, n: string) => {
			let note = footnotes.get(n)
			if (note === undefined) throw new Error(`line ${number}: footnote ${n} is not listed`)
			unused.delete(n)
			if (note === null) return ''
			note = note.replaceAll(IMAGE, (__, alt: string, path: string) => {
				const image = picture(path, alt, number)
				if (image) {
					waiting.push(image)
					notes.push({ kind: 'footnote-picture', line: number })
				}
				return ''
			})
			if (!note.trim()) {
				notes.push({ kind: 'footnote-empty', line: number })
				return ''
			}
			return `<Fussnote>${note}</Fussnote>`
		})

		const gap = GAP_WITH_TITLE.exec(text)
		if (gap) {
			// At the level of the numbered heading that follows: its sibling.
			const level =
				lines.slice(index + 1).flatMap((line) => HEADING.exec(line.text)?.[1] ?? [])[0] ?? '##'
			write(number, `${level} ${gap[1]}`, '', '<Luecke />')
			continue
		}

		if (!text.trim()) flush(number)
		write(number, text)
	}
	flush(all.length)
	for (const n of unused) {
		const listed = all.find(({ text }) => FOOTNOTE.exec(text)?.[1] === n)!
		notes.push({ kind: 'footnote-unmarked', line: listed.number })
	}

	// A heading may not skip a level (validateAtelierText). One that would is raised.
	const levels: [written: number, used: number][] = []
	const headed = output.map(({ text, number }) => {
		const match = HEADING.exec(text)
		if (!match) return text
		const written = match[1].length
		while (levels.length > 0 && levels.at(-1)![0] >= written) levels.pop()
		const parent = levels.at(-1)?.[1] ?? 1
		const used = Math.min(written, parent + 1)
		levels.push([written, used])
		if (used !== written) notes.push({ kind: 'heading-raised', line: number })
		return `${'#'.repeat(used)}${text.slice(written)}`
	})
	const body = headed
		.join('\n')
		.replaceAll(/\n{3,}/g, '\n\n')
		.trim()
	return { body: `${body}\n`, notes }
}
