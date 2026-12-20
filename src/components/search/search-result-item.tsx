import Link from 'next/link'

import { searchDialogHandle } from '@/components/search/search-dialog-handle'
import { Badge } from '@/components/ui/badge'
import { t } from '@/lib/dictionary'
import type { SearchHit } from '@/lib/search'

interface SearchResultItemProps {
	hit: SearchHit
	hitDomId: string
	hitActive: boolean
	subResultDomIds: readonly string[]
	activeSubResultIndex: number
}

// One Treffer (Figma T18 · Suche · Treffer): the type Badge and place meta,
// the title, the excerpt with Pagefind's own <mark> highlighting (SemiBold
// Graphit, no highlight colour — styled by the [&_mark] classes on each excerpt
// span below), and its heading hits as their own options, indented
// under a Haarlinie. Every row is an option of the dialog's listbox
// (role="option"), not a tab stop: arrow keys move `aria-activedescendant`
// on the input instead.
function SearchResultItem({
	hit,
	hitDomId,
	hitActive,
	subResultDomIds,
	activeSubResultIndex,
}: SearchResultItemProps) {
	function handleSelect() {
		searchDialogHandle.close()
	}

	return (
		<li>
			<Link
				id={hitDomId}
				href={hit.url}
				role="option"
				aria-selected={hitActive}
				data-active={hitActive || undefined}
				onClick={handleSelect}
				className="flex flex-col gap-1 rounded-lg border-l-2 border-l-transparent px-3 py-2.5 data-active:border-l-primary data-active:bg-muted"
			>
				{(hit.type || hit.place) && (
					<span className="flex items-center gap-2">
						{hit.type && <Badge variant="outline">{hit.type}</Badge>}
						{hit.place && (
							<span className="font-mono text-xs text-muted-foreground">{hit.place}</span>
						)}
					</span>
				)}
				<span className="font-heading text-xl text-foreground sm:text-2xl">{hit.title}</span>
				{/* Pagefind's own excerpt HTML: text it already indexed from this site's own
				    build, with <mark> around the matched words. 17px is the Source Text Rule's
				    teaser minimum for Literata (kartei-design-system.md), not on the text-* scale. */}
				<span
					className="font-serif text-[17px] text-muted-foreground [&_mark]:bg-transparent [&_mark]:font-semibold [&_mark]:text-foreground"
					dangerouslySetInnerHTML={{ __html: hit.excerpt }}
				/>
			</Link>
			{hit.subResults.length > 0 && (
				<ul className="ml-3 flex flex-col gap-1 border-l border-border pl-3">
					{hit.subResults.map((subResult, index) => (
						<li key={subResult.url}>
							<Link
								id={subResultDomIds[index]}
								href={subResult.url}
								role="option"
								aria-selected={index === activeSubResultIndex}
								data-active={index === activeSubResultIndex || undefined}
								onClick={handleSelect}
								className="flex flex-col gap-1 rounded-lg border-l-2 border-l-transparent px-3 py-2 data-active:border-l-primary data-active:bg-muted"
							>
								<span className="font-sans text-sm font-medium text-foreground">
									{t('search.headingHit', { title: subResult.title })}
								</span>
								<span
									className="font-serif text-[17px] text-muted-foreground [&_mark]:bg-transparent [&_mark]:font-semibold [&_mark]:text-foreground"
									dangerouslySetInnerHTML={{ __html: subResult.excerpt }}
								/>
							</Link>
						</li>
					))}
				</ul>
			)}
		</li>
	)
}

export { SearchResultItem }
