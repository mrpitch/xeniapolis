import * as React from 'react'

import { Luecke } from '@/components/teil/luecke'
import { GAP_MARK, type TextStueck } from '@/lib/schaubild'

// What the words of the card and the labels in the picture do to each other (issue #371).
interface WortBezug {
	// The keys of the labels the reader points at, here or in the picture.
	readonly pointed: readonly string[]
	// The key of the chosen one.
	readonly chosen?: string
	// The word under the pointer or with the focus, by its keys; undefined once it is left.
	readonly onPoint: (keys: readonly string[] | undefined) => void
	readonly onSelect: (keys: readonly string[]) => void
}

interface WortProps {
	keys: readonly string[]
	bezug: WortBezug
	children: string
}

function Wort({ keys, bezug: { pointed, chosen, onPoint, onSelect }, children }: WortProps) {
	const isPointed = keys.some((key) => pointed.includes(key))

	function handleEnter() {
		onPoint(keys)
	}

	function handleLeave() {
		onPoint(undefined)
	}

	function handleClick() {
		onSelect(keys)
	}

	return (
		<button
			type="button"
			data-slot="wort"
			data-pointed={isPointed || undefined}
			aria-pressed={chosen !== undefined && keys.includes(chosen)}
			onPointerEnter={handleEnter}
			onPointerLeave={handleLeave}
			onFocus={handleEnter}
			onBlur={handleLeave}
			onClick={handleClick}
			className="inline cursor-pointer rounded-xs text-left text-primary underline decoration-dotted underline-offset-4 outline-none select-text focus-visible:ring-3 focus-visible:ring-ring aria-pressed:bg-primary aria-pressed:text-primary-foreground data-pointed:bg-primary data-pointed:text-primary-foreground"
		>
			{children}
		</button>
	)
}

// The short mark of a Teil at each gap of the manuscript, also at one on a line of its own.
function withLuecken(text: string): React.ReactNode {
	return text.split(GAP_MARK).map((part, index) => (
		// eslint-disable-next-line restrictions/array-index-key -- a piece has no ID and never moves
		<React.Fragment key={index}>
			{index > 0 && <Luecke />}
			{part}
		</React.Fragment>
	))
}

// A text of the Lesekarte. The words that stand as labels in the picture are buttons where
// `bezug` is given; without it, the text is only to be read.
function LeseText({ stuecke, bezug }: { stuecke: readonly TextStueck[]; bezug?: WortBezug }) {
	return stuecke.map(({ text, keys }, index) => (
		// eslint-disable-next-line restrictions/array-index-key -- a piece has no ID and never moves
		<React.Fragment key={index}>
			{keys && bezug ? (
				<Wort keys={keys} bezug={bezug}>
					{text}
				</Wort>
			) : (
				withLuecken(text)
			)}
		</React.Fragment>
	))
}

export { LeseText, type WortBezug }
