import type { Loaded } from './loader'
import { resolveReference } from './references'
import type { Person, Visibility } from './types'
import { mitwirkendeUrl } from './urls'

// Resolves every Person's URL — the Mitwirkende area's own URL plus its own
// folder slug. A Person has no references, so a Draft is the only thing left
// out.
export function resolvePersonen(
	documents: readonly Loaded<'person'>[],
	isVisible: Visibility,
): Person[] {
	return documents
		.filter(isVisible)
		.map(({ file: _file, ...document }) => ({ ...document, url: mitwirkendeUrl(document.id) }))
}

const ZUR_PERSON_FIELD = 'zurPerson'

// Checks the Person a Seite's own `zurPerson` names (issue #313), Drafts
// included, on whichever Seite sets it. Only the Einstieg shows the note.
export function validateZurPerson(
	seiten: readonly Loaded<'seite'>[],
	personen: readonly Loaded<'person'>[],
	isVisible: Visibility,
): void {
	for (const seite of seiten) {
		if (seite.zurPerson) {
			resolveReference(seite, ZUR_PERSON_FIELD, seite.zurPerson.personId, personen, isVisible)
		}
	}
}
