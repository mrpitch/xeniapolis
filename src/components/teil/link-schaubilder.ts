import type * as React from 'react'

import { Abbildung } from '@/components/teil/abbildung'
import { cloneWhere } from '@/components/teil/clone-where'
import type { Schaubild } from '@/lib/content'

interface LinkedSchaubild extends Pick<Schaubild, 'url'> {
	readonly abbildung?: Pick<NonNullable<Schaubild['abbildung']>, 'anchor' | 'position'>
}

// A Teil's body with the way to its Schaubild on every Abbildung that has one. Both
// sides count the `<Abbildung>` of the same text (issue #359).
function linkSchaubilder(
	body: React.ReactNode,
	schaubilder: readonly LinkedSchaubild[],
): React.ReactNode {
	if (schaubilder.length === 0) return body
	return cloneWhere<React.ComponentProps<typeof Abbildung>>(
		body,
		(type) => type === Abbildung,
		(position) => {
			const schaubild = schaubilder.find((item) => item.abbildung?.position === position)
			return schaubild && { id: schaubild.abbildung?.anchor, schaubildUrl: schaubild.url }
		},
	).body
}

export { linkSchaubilder }
