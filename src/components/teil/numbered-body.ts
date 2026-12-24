import type * as React from 'react'

import { fussnotenOf } from './fussnoten-of'
import { numberMatrizen, numberUebersichten } from './number-by-position'

// The text of a Teil or an Aufsatz with its matrices, overviews and footnotes numbered. The body
// comes called, not as an element, so that each step can read what it returns.
function numberedBody(body: React.ReactNode) {
	return fussnotenOf(numberUebersichten(numberMatrizen(body)))
}

export { numberedBody }
