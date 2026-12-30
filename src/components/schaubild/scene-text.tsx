import { cn } from 'cn'
import type * as React from 'react'

import type { SceneText as SceneTextData } from '@/lib/content'

import type { KarteiLook } from './kartei-look'
import { toPixels } from './to-pixels'

interface SceneTextProps {
	text: SceneTextData
	width: number
	height: number
	// Undefined for the original drawing.
	kartei?: KarteiLook
	// What the outline of the form takes from its box, on top of the insets of the text.
	formInsets?: readonly number[]
	// The author drew the form by hand, so its box says little about its outline.
	isFreeform?: boolean
}

const JUSTIFY = { top: 'flex-start', middle: 'center', bottom: 'flex-end' } as const

// Where a line stands that is longer than its box: it sticks out on both sides of a
// centred one, as in PowerPoint. `text-align` alone would push it to the right.
const ALIGN_SELF = { left: 'flex-start', center: 'center', right: 'flex-end' } as const

// PowerPoint's own body face. Carlito has the same widths, so lines break as the
// author saw them where one of the two is installed.
const DEFAULT_FONT = 'Calibri, Carlito, Arial, sans-serif'

// The part of a side that one inset takes in the Kartei drawing: enough to keep the words off
// the line, and no more, because its wider type needs the room on a small form.
const MIN_INSET = 0.02
const MAX_INSET = 0.05

// The words on a form, set as the author did or in the faces of the Kartei. SVG can't break
// lines, so they are HTML in a foreignObject. Nothing in it may be positioned, transformed or
// transparent: Safari would draw that in the wrong place.
function SceneText({
	text,
	width,
	height,
	kartei,
	formInsets = [0, 0, 0, 0],
	isFreeform,
}: SceneTextProps) {
	const { anchor, paragraphs } = text
	const nowrap = text.nowrap || kartei?.nowrap
	const [left, top, right, bottom] = text.insets.map((inset, index) => {
		if (!kartei) return inset
		const side = index % 2 === 0 ? width : height
		return formInsets[index] + Math.min(Math.max(inset, MIN_INSET * side), MAX_INSET * side)
	})
	const box: React.CSSProperties = {
		width,
		height,
		padding: `${top}px ${right}px ${bottom}px ${left}px`,
		// `safe`: words too high for the form stick out at its bottom only, where `fitWords`
		// can measure them.
		justifyContent: kartei ? `safe ${JUSTIFY[anchor]}` : JUSTIFY[anchor],
		whiteSpace: nowrap ? 'pre' : 'pre-wrap',
		fontFamily: kartei ? undefined : DEFAULT_FONT,
	}

	// In a Kartei drawing `fitWords` sets the words smaller with `--fit` and takes blank lines
	// away with `--blank-line`.
	function fontSize(points: number, isBlank: boolean): number | string {
		const size = toPixels(points)
		if (!kartei) return size
		const fit = isBlank ? 'var(--fit, 1) * var(--blank-line, 1)' : 'var(--fit, 1)'
		return `calc(${size * kartei.face.scale}px * ${fit})`
	}

	function runStyle(
		run: (typeof paragraphs)[number]['runs'][number],
		isBlank: boolean,
	): React.CSSProperties {
		return {
			fontSize: fontSize(run.size, isBlank),
			...(!kartei && {
				color: run.color,
				fontWeight: run.bold ? 700 : 400,
				fontFamily: run.font && `"${run.font}", ${DEFAULT_FONT}`,
			}),
			fontStyle: run.italic ? 'italic' : undefined,
			textDecoration: run.href && 'underline',
		}
	}

	return (
		<foreignObject
			data-slot="scene-text"
			width={width}
			height={height}
			className="overflow-visible"
		>
			<div
				data-fit={kartei && (isFreeform ? 'outline' : 'box')}
				className={cn(
					'box-border flex flex-col',
					kartei ? ['leading-[1.15]', kartei.words] : 'leading-[1.2]',
				)}
				style={box}
			>
				{paragraphs.map(({ align, runs }, index) => {
					const isBlank = runs.every(({ text }) => text.trim() === '')
					return (
						<div
							// eslint-disable-next-line restrictions/array-index-key -- a paragraph has no ID and never moves
							key={index}
							// The height of a line follows the largest type in it, not the page's 16px.
							style={{
								textAlign: align,
								// Fitted words never stick out, so the Kartei drawing needs none.
								alignSelf: nowrap && !kartei && align !== 'justify' ? ALIGN_SELF[align] : undefined,
								fontSize: fontSize(Math.max(...runs.map(({ size }) => size)), isBlank),
							}}
						>
							{runs.map((run, runIndex) => (
								<span
									// eslint-disable-next-line restrictions/array-index-key -- a run has no ID and never moves
									key={runIndex}
									className={kartei && (run.bold ? kartei.face.bold : kartei.face.regular)}
									style={runStyle(run, isBlank)}
								>
									{run.text}
								</span>
							))}
						</div>
					)
				})}
			</div>
		</foreignObject>
	)
}

export { SceneText }
