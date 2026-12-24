import { Children, cloneElement, isValidElement, type ReactNode } from 'react'

import { Matrix } from '@/components/teil/matrix'

// A Teil's body with every Matrix without a title numbered by its position. Each is a named
// region, and a screen reader can't tell regions of the same name apart. Like fussnotenOf,
// it reads the elements before React renders them.
function numberMatrizen(body: ReactNode): ReactNode {
	let count = 0

	function visit(nodes: ReactNode): ReactNode {
		return Children.map(nodes, (node) => {
			if (!isValidElement<{ titel?: string; nummer?: number; children?: ReactNode }>(node))
				return node
			const { titel, children } = node.props
			if (node.type === Matrix && titel === undefined) {
				count += 1
				return cloneElement(node, { nummer: count })
			}
			return children ? cloneElement(node, undefined, visit(children)) : node
		})
	}

	return visit(body)
}

export { numberMatrizen }
