// PROTOTYPE (issue #272, throwaway): MiniSearch side of the comparison page.
import MiniSearch from 'minisearch'

import { MINI_OPTIONS } from './terms'

type Hit = { id: string; title: string; url: string; kind: string; score: number; terms: string[] }

let mini: MiniSearch | undefined
let docs: Record<string, string> | undefined

export async function loadMini(): Promise<{ indexBytes: number; ms: number }> {
	const t0 = performance.now()
	const res = await fetch('/prototype-search/minisearch-index.json')
	const text = await res.text()
	mini = MiniSearch.loadJSON(text, MINI_OPTIONS as never)
	return { indexBytes: text.length, ms: performance.now() - t0 }
}

export async function loadDocs(): Promise<number> {
	if (docs) return 0
	const res = await fetch('/prototype-search/minisearch-docs.json')
	const text = await res.text()
	docs = JSON.parse(text)
	return text.length
}

export function searchMini(query: string): { hits: Hit[]; ms: number } {
	const t0 = performance.now()
	const hits = (mini?.search(query) ?? []) as unknown as Hit[]
	return { hits, ms: performance.now() - t0 }
}

export function snippet(url: string, query: string): string {
	const text = docs?.[url] ?? ''
	const words = query
		.toLowerCase()
		.split(/\s+/)
		.filter((w) => w.length > 1)
	const lower = text.toLowerCase()
	let at = -1
	for (const w of words) {
		at = lower.indexOf(w)
		if (at >= 0) break
	}
	if (at < 0) return text.slice(0, 160)
	const start = Math.max(0, at - 70)
	const raw = text.slice(start, at + 130)
	const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
	let out = esc(raw)
	for (const w of words)
		out = out.replace(
			new RegExp(`(${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'),
			'<mark>$1</mark>',
		)
	return (start > 0 ? '…' : '') + out + '…'
}

;(window as unknown as { mini: unknown }).mini = { loadMini, loadDocs, searchMini, snippet }
