import type { BodyNode } from './body-tree'
import { listNodes, parseBody, stringProp } from './body-tree'
import { BODY_LINK_FIELD, ContentValidationError } from './errors'
import { ATELIER_ID, strangOfId } from './locations'
import type { Referenceable, Referrer } from './references'
import { assertNotDraft } from './references'
import type { OutlineEintrag, Visibility } from './types'

// A document of the Atelier as a link's target. Only a Teil's page has anchors
// so far, so every other outline is empty.
export interface AtelierLinkTarget extends Referenceable {
	readonly outline: readonly OutlineEintrag[]
}

// The body a link stands in: its document's ID and, in the Atelier, its own
// outline, which a translation has for itself.
export interface LinkingBody extends Referrer {
	readonly id: string
	readonly body: string
	readonly outline: readonly OutlineEintrag[]
}

// Stands in for the site's own host, which decides nothing here.
const SITE = 'https://site.invalid'

function linkOf(node: BodyNode): string | undefined {
	if (node.type === 'link' || node.type === 'definition') return node.url
	return stringProp(node, 'href')
}

// Every link in a body to an address of the Atelier, checked like a reference
// (issue #312): the address has to be a document's, and an anchor one of its
// headings. In every type of the Atelier the address is the document's folder
// path (urls.ts), so its ID; a body there may also link relatively. A body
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
		const id = url?.pathname.slice(1) ?? ''
		if (url?.origin !== SITE || strangOfId(id) !== ATELIER_ID) continue

		const target = targets.get(id)
		if (!target) {
			throw new ContentValidationError(
				referrer.file,
				BODY_LINK_FIELD,
				`links to an unknown address: ${link}`,
			)
		}
		assertNotDraft(referrer, BODY_LINK_FIELD, target, isVisible)

		const anchor = url.hash.slice(1)
		const { outline } = id === referrer.id ? referrer : target
		if (anchor !== '' && !outline.some((heading) => heading.id === anchor)) {
			throw new ContentValidationError(
				referrer.file,
				BODY_LINK_FIELD,
				`links to an unknown anchor: ${link}`,
			)
		}
	}
}
