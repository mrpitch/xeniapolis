import type { BodyNode } from './body-tree'
import { listNodes, parseBody, stringProp } from './body-tree'
import { BODY_LINK_FIELD, ContentValidationError } from './errors'
import { ATELIER_ID, strangOfId } from './locations'
import type { Referenceable, Referrer } from './references'
import { assertNotDraft } from './references'
import type { Visibility } from './types'

// A document of the Atelier as a link's target, with the anchors on its page: the
// headings of a Teil, the Werke in the Werkgeschichte (graph.ts).
export interface AtelierLinkTarget extends Referenceable {
	readonly anchors: readonly string[]
}

// The body a link stands in: its document's ID and, in the Atelier, the anchors
// on its own page, which a translation has for itself.
export interface LinkingBody extends Referrer {
	readonly id: string
	readonly body: string
	readonly anchors: readonly string[]
}

// Stands in for the site's own host, which decides nothing here.
const SITE = 'https://site.invalid'

function linkOf(node: BodyNode): string | undefined {
	if (node.type === 'link' || node.type === 'definition') return node.url
	return stringProp(node, 'href')
}

// Every link in a body to an address of the Atelier, checked like a reference
// (issue #312): the address has to be a document's, and an anchor one on
// its page. In the Atelier the address is the document's folder
// path (urls.ts), so its ID, except for a Schaubild: `targets` is keyed by the address.
// A body there may also link relatively. A body
// outside the Atelier that never names it isn't parsed.
export function validateAtelierLinks(
	referrer: LinkingBody,
	targets: ReadonlyMap<string, AtelierLinkTarget>,
	isVisible: Visibility,
): void {
	const isInAtelier = strangOfId(referrer.id) === ATELIER_ID
	if (!isInAtelier && !referrer.body.includes(ATELIER_ID)) return

	for (const node of listNodes(parseBody(referrer.file, referrer.body))) {
		const link = linkOf(node)
		if (link === undefined || (!isInAtelier && !link.startsWith('/'))) continue
		const url = URL.parse(link, `${SITE}/${referrer.id}`)
		const address = url?.pathname.slice(1) ?? ''
		if (url?.origin !== SITE || strangOfId(address) !== ATELIER_ID) continue

		const target = targets.get(address)
		if (!target) {
			throw new ContentValidationError(
				referrer.file,
				BODY_LINK_FIELD,
				`links to an unknown address: ${link}`,
			)
		}
		assertNotDraft(referrer, BODY_LINK_FIELD, target, isVisible)

		const anchor = url.hash.slice(1)
		const { anchors } = address === referrer.id ? referrer : target
		if (anchor !== '' && !anchors.includes(anchor)) {
			throw new ContentValidationError(
				referrer.file,
				BODY_LINK_FIELD,
				`links to an unknown anchor: ${link}`,
			)
		}
	}
}
