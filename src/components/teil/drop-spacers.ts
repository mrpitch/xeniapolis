import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react'

interface CellProps {
	colSpan?: number
	rowSpan?: number
	children?: ReactNode
}

interface Cell {
	element: ReactElement<CellProps>
	column: number
	columns: number
	rows: number
	isFilled: boolean
}

function isFilled(children: ReactNode): boolean {
	return Children.toArray(children).some((child) =>
		typeof child === 'string'
			? child.trim() !== ''
			: !(isValidElement(child) && child.type === 'br'),
	)
}

// Places each cell in its column, past those a cell above still covers.
function placeCells(rows: ReactElement<CellProps>[]): Cell[][] {
	const taken = rows.map(() => new Set<number>())
	return rows.map((row, rowIndex) => {
		let column = 0
		return Children.toArray(row.props.children)
			.filter((child) => isValidElement<CellProps>(child))
			.map((element) => {
				while (taken[rowIndex].has(column)) column += 1
				const columns = Number(element.props.colSpan ?? 1)
				const span = Number(element.props.rowSpan ?? 1)
				for (const covered of taken.slice(rowIndex, rowIndex + span)) {
					for (let offset = 0; offset < columns; offset += 1) covered.add(column + offset)
				}
				const cell = {
					element,
					column,
					columns,
					rows: span,
					isFilled: isFilled(element.props.children),
				}
				column += columns
				return cell
			})
	})
}

function isRow(node: ReactNode): boolean {
	return isValidElement(node) && node.type === 'tr'
}

// Takes out the rows and columns in which nothing starts: a source that lays out
// with a table uses them as spacers, and here they would be empty bordered cells.
// A cell that spans one gets that much shorter. Anything but rows stays as it is.
function dropSpacers(children: ReactNode): ReactNode {
	const nodes = Children.toArray(children).filter(
		(child) => typeof child !== 'string' || child.trim() !== '',
	)
	if (!nodes.every(isRow)) return children
	const rows = nodes as ReactElement<CellProps>[]
	const grid = placeCells(rows)
	const keptRows = new Set(
		grid.flatMap((cells, row) => (cells.some((c) => c.isFilled) ? [row] : [])),
	)
	const keptColumns = new Set(
		grid.flatMap((cells) => cells.filter((c) => c.isFilled).map((c) => c.column)),
	)

	function keptOf(kept: Set<number>, from: number, length: number): number[] {
		return Array.from({ length }, (_, offset) => from + offset).filter((i) => kept.has(i))
	}

	// A cell moves down to the first row it covers that stays: its own may be a spacer.
	const moved = rows.map((): Cell[] => [])
	grid.forEach((cells, rowIndex) => {
		for (const cell of cells) {
			const [first] = keptOf(keptRows, rowIndex, cell.rows)
			if (first === undefined || keptOf(keptColumns, cell.column, cell.columns).length === 0) {
				continue
			}
			// A span past the last row is the source's own.
			const past = Math.max(0, rowIndex + cell.rows - rows.length)
			moved[first].push({ ...cell, rows: keptOf(keptRows, rowIndex, cell.rows).length + past })
		}
	})

	return rows.flatMap((row, rowIndex) => {
		if (!keptRows.has(rowIndex)) return []
		const cells = moved[rowIndex]
			.toSorted((a, b) => a.column - b.column)
			.map(({ element, column, columns, rows: rowSpan }) => {
				const colSpan = keptOf(keptColumns, column, columns).length
				return cloneElement(element, {
					key: column,
					colSpan: colSpan > 1 ? colSpan : undefined,
					rowSpan: rowSpan > 1 ? rowSpan : undefined,
				})
			})
		return cloneElement(row, undefined, ...cells)
	})
}

export { dropSpacers }
