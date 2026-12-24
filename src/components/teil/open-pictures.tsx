import { Children, cloneElement, Fragment, isValidElement, type ReactNode } from 'react'

import { Vollbild } from '@/components/teil/vollbild'

// Where a picture beside text can stand. An `<Abbildung>` has its own button, and
// a link or a footnote can't hold one.
const AROUND_A_PICTURE = new Set<unknown>([
	Fragment,
	'tr',
	'td',
	'th',
	'p',
	'ul',
	'ol',
	'li',
	'em',
	'strong',
])

// Gives every plain `![alt](path)` in the cells of a table the button that opens
// it at full screen: in a cell the picture is too small to read.
function openPictures(nodes: ReactNode): ReactNode {
	return Children.map(nodes, (node) => {
		if (!isValidElement<{ src?: unknown; children?: ReactNode }>(node)) return node
		if (typeof node.props.src === 'string') {
			return (
				<span className="flex flex-col items-start gap-2">
					{node}
					<Vollbild>{node}</Vollbild>
				</span>
			)
		}
		if (!AROUND_A_PICTURE.has(node.type) || node.props.children === undefined) return node
		return cloneElement(node, undefined, openPictures(node.props.children))
	})
}

export { openPictures }
