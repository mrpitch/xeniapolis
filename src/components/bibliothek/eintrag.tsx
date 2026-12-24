import Link from 'next/link'

import { Badge } from '@/components/ui/badge'
import { decorativeCta, Item, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item'
import { t } from '@/lib/dictionary'

interface BibliothekEintragProps {
	badge: string
	title: string
	meta: string
	href: string
	// Item's own `render` swap (below) makes its generic props' element type
	// ('div') diverge from what actually renders (the Link `render` gives
	// it), so forwarding its full native prop set, ref included, would type
	// against the wrong element — only `className` is safe to accept and
	// pass on, the same guarantee the component blueprint asks for.
	className?: string
}

// Xenia / Bibliothek / Eintrag (Figma 36578:8492, epic #180 issue #181): a
// compact row for a Bibliothek document inside another list, such as a
// Viertel's "Mehr aus dem Viertel" (epic #180's own extension of issue #92's
// list to Dossiers and Mosaik-Bausteine), which also lists the districts in the
// Werke (issue #323). The whole row is the link; the
// ghost "Lesen" at its end only restates that destination, so it's Item's
// own `decorativeCta`, not a second interactive element.
function BibliothekEintrag({ badge, title, meta, href, className }: BibliothekEintragProps) {
	return (
		<Item
			data-slot="bibliothek-eintrag"
			render={<Link href={href} />}
			variant="outline"
			className={className}
		>
			<Badge variant="secondary">{badge}</Badge>
			<ItemContent>
				<ItemTitle>{title}</ItemTitle>
				<ItemDescription>{meta}</ItemDescription>
			</ItemContent>
			{decorativeCta('ghost', t('bibliothek.eintrag.cta'))}
		</Item>
	)
}

export { BibliothekEintrag }
