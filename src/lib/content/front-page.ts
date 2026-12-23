import { ContentValidationError, SITE_FILE_NAME } from './errors'
import type { Strang, StrangOrShared } from './locations'
import { documentFile, ROOT_STRANG, STRAENGE } from './locations'
import type { Seite, Site } from './types'

// Checks the front page each Strang configures in site.json (issue #301): its
// ID must name a Seite. A Strang with published content also needs one, and not
// a Draft; until then it may leave it out, as the Atelier does before its first
// Werk. The Wissensstadt always needs one, since the logo of shared pages
// and the 404 page links to it.
export function validateFrontPages(
	site: Site,
	seiten: readonly Seite[],
	publishedStraenge: ReadonlySet<StrangOrShared>,
	isVisible: (seite: Seite) => boolean,
): void {
	const seiteById = new Map(seiten.map((seite) => [seite.id, seite]))

	function check(strang: Strang): void {
		function fail(reason: string): never {
			throw new ContentValidationError(
				SITE_FILE_NAME,
				`straenge.${strang}.frontPageId`,
				`${reason} (Strang "${strang}")`,
			)
		}

		const { frontPageId } = site.straenge[strang]
		const isNeeded = strang === ROOT_STRANG || publishedStraenge.has(strang)
		if (frontPageId === undefined) {
			if (isNeeded) fail('no front page is configured')
			return
		}
		const seite = seiteById.get(frontPageId)
		if (!seite) fail(`unknown Seite ID "${frontPageId}"`)
		if (isNeeded && !isVisible(seite)) fail(`${documentFile(frontPageId)} is a Draft`)
	}

	STRAENGE.forEach(check)
}
