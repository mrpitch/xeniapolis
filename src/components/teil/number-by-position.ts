import { Children, cloneElement, isValidElement, type ReactNode } from 'react'

import { Matrix } from '@/components/teil/matrix'
import { Uebersicht } from '@/components/teil/uebersicht'

interface NumberedProps {
	titel?: string
	nummer?: number
	children?: ReactNode
}

// The body with the position, as `nummer`, on every element `counts` picks. It
// reads the elements before React renders them, like fussnotenOf.
function numberWhere(
	body: ReactNode,
	counts: (type: unknown, props: NumberedProps) => boolean,
): { body: ReactNode; count: number } {
	let count = 0

	function visit(nodes: ReactNode): ReactNode {
		return Children.map(nodes, (node) => {
			if (!isValidElement<NumberedProps>(node)) return node
			if (counts(node.type, node.props)) {
				count += 1
				return cloneElement(node, { nummer: count })
			}
			const { children } = node.props
			return children ? cloneElement(node, undefined, visit(children)) : node
		})
	}

	return { body: visit(body), count }
}

// A Teil's body with every Matrix without a title numbered. Each is a named
// region, and a screen reader can't tell regions of the same name apart.
function numberMatrizen(body: ReactNode): ReactNode {
	return numberWhere(body, (type, { titel }) => type === Matrix && titel === undefined).body
}

// The same for the author's overviews, which all have one label. A Teil with a
// single one keeps it as it is.
function numberUebersichten(body: ReactNode): ReactNode {
	const numbered = numberWhere(body, (type) => type === Uebersicht)
	return numbered.count > 1 ? numbered.body : body
}

export { numberMatrizen, numberUebersichten }
