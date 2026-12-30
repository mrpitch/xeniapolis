import type * as React from 'react'

import type { SceneText as SceneTextData } from '@/lib/content'

interface SceneTextProps {
	text: SceneTextData
	width: number
	height: number
}

const JUSTIFY = { top: 'flex-start', middle: 'center', bottom: 'flex-end' } as const

// Where a line stands that is longer than its box: it sticks out on both sides of a
// centred one, as in PowerPoint. `text-align` alone would push it to the right.
const ALIGN_SELF = { left: 'flex-start', center: 'center', right: 'flex-end' } as const

// PowerPoint's own body face. Carlito has the same widths, so lines break as the
// author saw them where one of the two is installed.
const DEFAULT_FONT = 'Calibri, Carlito, Arial, sans-serif'

function toPixels(points: number): number {
	return (points * 96) / 72
}

// The words on a form, set as the author did. SVG can't break lines, so they are HTML in
// a foreignObject. Nothing in it may be positioned, transformed or transparent:
// Safari would draw that in the wrong place.
function SceneText({ text, width, height }: SceneTextProps) {
	const { anchor, nowrap, paragraphs } = text
	const [left, top, right, bottom] = text.insets
	const box: React.CSSProperties = {
		width,
		height,
		padding: `${top}px ${right}px ${bottom}px ${left}px`,
		justifyContent: JUSTIFY[anchor],
		whiteSpace: nowrap ? 'pre' : 'pre-wrap',
		fontFamily: DEFAULT_FONT,
	}

	return (
		<foreignObject
			data-slot="scene-text"
			width={width}
			height={height}
			className="overflow-visible"
		>
			<div className="box-border flex flex-col leading-[1.2]" style={box}>
				{paragraphs.map(({ align, runs }, index) => (
					<div
						// eslint-disable-next-line restrictions/array-index-key -- a paragraph has no ID and never moves
						key={index}
						// The height of a line follows the largest type in it, not the page's 16px.
						style={{
							textAlign: align,
							alignSelf: nowrap && align !== 'justify' ? ALIGN_SELF[align] : undefined,
							fontSize: toPixels(Math.max(...runs.map(({ size }) => size))),
						}}
					>
						{runs.map((run, runIndex) => (
							<span
								// eslint-disable-next-line restrictions/array-index-key -- a run has no ID and never moves
								key={runIndex}
								style={{
									fontSize: toPixels(run.size),
									color: run.color,
									fontWeight: run.bold ? 700 : 400,
									fontStyle: run.italic ? 'italic' : undefined,
									fontFamily: run.font && `"${run.font}", ${DEFAULT_FONT}`,
									textDecoration: run.href && 'underline',
								}}
							>
								{run.text}
							</span>
						))}
					</div>
				))}
			</div>
		</foreignObject>
	)
}

export { SceneText }
