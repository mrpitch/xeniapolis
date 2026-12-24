import { ContentValidationError } from './errors'
import type { Strang } from './locations'
import { documentFile, LANDINGPAGE_ID } from './locations'
import type { Seite } from './types'

const STRANG_TEXTE_FIELD = 'strangTexte'

// Checks that the Landingpage has a sentence and a link label for each Strang it
// shows (issue #328). A text for a Strang without published content is allowed
// and not shown, so it can be written before the first Werk.
export function validateLandingpage(
	landingpage: Seite | undefined,
	straenge: readonly { readonly strang: Strang }[],
): void {
	if (!landingpage) return
	for (const { strang } of straenge) {
		if (!landingpage.strangTexte?.[strang]) {
			throw new ContentValidationError(
				documentFile(LANDINGPAGE_ID),
				`${STRANG_TEXTE_FIELD}.${strang}`,
				`the Landingpage shows the Strang "${strang}" and has no text for it`,
			)
		}
	}
}
