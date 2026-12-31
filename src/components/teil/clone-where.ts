import { Children, cloneElement, isValidElement, type ReactNode } from 'react'

// The body with props added to every element `picks` accepts. `propsAt` gets the
// element's position among them, counted from 0. It reads the elements before React
// renders them, like fussnotenOf, and looks for no further one inside a picked one.
function cloneWhere<Props extends { children?: ReactNode }>(
	body: ReactNode,
	picks: (type: unknown, props: Props) => boolean,
	propsAt: (position: number) => Partial<Props> | undefined,
): { body: ReactNode; count: number } {
	let count = 0

	function visit(nodes: ReactNode): ReactNode {
		return Children.map(nodes, (node) => {
			if (!isValidElement<Props>(node)) return node
			if (picks(node.type, node.props)) {
				const props = propsAt(count)
				count += 1
				return props ? cloneElement(node, props) : node
			}
			const { children } = node.props
			return children ? cloneElement(node, undefined, visit(children)) : node
		})
	}

	return { body: visit(body), count }
}

export { cloneWhere }
