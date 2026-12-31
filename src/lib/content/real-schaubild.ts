import { buildContentGraph } from './graph'
import { REAL_CONTENT_DIR } from './index'

const preview = buildContentGraph(REAL_CONTENT_DIR, { development: true })
const release = buildContentGraph(REAL_CONTENT_DIR, { development: false })

// For the tests of the checked-in Lesegänge: a Schaubild of the real content as the owner
// previews it, Draft or not, and as a release has it (`undefined` for a Draft).
export function realSchaubild(id: string) {
	const schaubild = preview.getSchaubild(id)
	return {
		schaubild,
		blickpunkte: schaubild?.lesegang?.blickpunkte ?? [],
		released: release.getSchaubild(id),
	}
}
