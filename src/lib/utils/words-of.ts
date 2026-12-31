import type { SceneText } from '@/lib/content'

// The words of a text in a scene on one line, '' for one that has only blanks.
export function wordsOf(text: SceneText | undefined): string {
	const lines = text?.paragraphs.map(({ runs }) => runs.map((run) => run.text).join('')) ?? []
	return lines.join(' ').replace(/\s+/g, ' ').trim()
}
