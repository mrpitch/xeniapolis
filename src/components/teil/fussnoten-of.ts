import { Children, cloneElement, isValidElement, type ReactNode } from 'react'

import { Fussnote } from '@/components/teil/fussnote'

interface FussnotenEintrag {
	readonly nummer: number
	readonly text: ReactNode
}

// A Teil's body with every footnote numbered by its position, and the footnotes
// themselves for the list at the end. It reads the elements before React renders
// them, because the order in which React renders a long page is not the order of the text.
function fussnotenOf(body: ReactNode): { body: ReactNode; fussnoten: FussnotenEintrag[] } {
	const fussnoten: FussnotenEintrag[] = []

	function numberFussnoten(nodes: ReactNode): ReactNode {
		return Children.map(nodes, (node) => {
			if (!isValidElement<{ nummer?: number; children?: ReactNode }>(node)) return node
			const { children } = node.props
			if (node.type === Fussnote) {
				const nummer = fussnoten.length + 1
				fussnoten.push({ nummer, text: children })
				return cloneElement(node, { nummer })
			}
			return children ? cloneElement(node, undefined, numberFussnoten(children)) : node
		})
	}

	return { body: numberFussnoten(body), fussnoten }
}

export { type FussnotenEintrag, fussnotenOf }
