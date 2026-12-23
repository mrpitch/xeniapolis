import {
	Children,
	cloneElement,
	Fragment,
	isValidElement,
	type ReactElement,
	type ReactNode,
} from 'react'

import { Abbildung } from '@/components/teil/abbildung'

// What only arranges its content. A header cell is not here: a source that marks
// one has a table.
const ARRANGEMENT = new Set<unknown>([Fragment, 'tbody', 'tr', 'td', 'p', 'br'])

// The pictures in what a body wrote, in order: an `<Abbildung>` or a plain
// `![alt](path)`, which a page renders with an `img` component of its own and
// only its `src` gives away. Each gets a key, because two cells give theirs the
// same one. Undefined when there is anything else, or nothing.
function picturesOf(children: ReactNode): ReactElement[] | undefined {
	const pictures: ReactElement[] = []

	function collect(nodes: ReactNode): boolean {
		return Children.toArray(nodes).every((node) => {
			if (typeof node === 'string') return node.trim() === ''
			if (!isValidElement<{ src?: unknown; children?: ReactNode }>(node)) return false
			if (node.type === Abbildung || typeof node.props.src === 'string') {
				pictures.push(cloneElement(node, { key: `bild-${pictures.length}` }))
				return true
			}
			return ARRANGEMENT.has(node.type) && collect(node.props.children)
		})
	}

	return collect(children) && pictures.length > 0 ? pictures : undefined
}

export { picturesOf }
