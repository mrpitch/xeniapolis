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
				const columns = element.props.colSpan ?? 1
				const span = element.props.rowSpan ?? 1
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

// Takes out the rows and columns in which nothing starts: a source that lays out
// with a table uses them as spacers, and here they would be empty bordered cells.
// A cell that spans one gets that much shorter.
function dropSpacers(children: ReactNode): ReactNode {
	const rows = Children.toArray(children).filter(
		(child) => isValidElement<CellProps>(child) && child.type === 'tr',
	) as ReactElement<CellProps>[]
	const grid = placeCells(rows)
	const keptRows = new Set(
		grid.flatMap((cells, row) => (cells.some((c) => c.isFilled) ? [row] : [])),
	)
	const keptColumns = new Set(
		grid.flatMap((cells) => cells.filter((c) => c.isFilled).map((c) => c.column)),
	)

	function countKept(kept: Set<number>, from: number, length: number): number {
		return Array.from({ length }, (_, offset) => from + offset).filter((i) => kept.has(i)).length
	}

	return rows.flatMap((row, rowIndex) => {
		if (!keptRows.has(rowIndex)) return []
		// A cell from a dropped row never starts here: it would have been filled.
		const cells = grid[rowIndex].flatMap(({ element, column, columns, rows: span }) => {
			const colSpan = countKept(keptColumns, column, columns)
			// A span past the last row is the source's own.
			const rowSpan =
				countKept(keptRows, rowIndex, span) + Math.max(0, rowIndex + span - rows.length)
			if (colSpan === 0) return []
			return cloneElement(element, {
				colSpan: colSpan > 1 ? colSpan : undefined,
				rowSpan: rowSpan > 1 ? rowSpan : undefined,
			})
		})
		return cloneElement(row, undefined, ...cells)
	})
}

export { dropSpacers }
