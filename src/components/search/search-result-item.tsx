import { cn } from 'cn'
import Link from 'next/link'

import { searchDialogHandle } from '@/components/search/search-dialog-handle'
import { SearchExcerpt } from '@/components/search/search-excerpt'
import { ueberschriftTitel } from '@/components/teil/ueberschrift-titel'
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

// A hit row and a heading-hit row differ only in padding; both mark the
// active option with a Primary bar and a Muted wash, and break a word that is
// longer than the row.
const ROW_CLASS_NAME =
	'flex flex-col gap-1 rounded-lg border-l-2 border-l-transparent wrap-break-word data-active:border-l-primary data-active:bg-muted'

// Where the page belongs, from the Strang down; undefined for a shared page.
function originOf({ strang, place, werk, teil }: SearchHit): string | undefined {
	return [strang, place, werk, teil].reduce(
		(origin, step) => (origin && step ? t('search.origin', { origin, step }) : (step ?? origin)),
		undefined,
	)
}

// One Treffer (Figma T18 · Suche · Treffer): the type Badge, where the page
// belongs (Strang, then Viertel or Werk and Teil), the title, the excerpt with
// Pagefind's own <mark> highlighting (SearchExcerpt), and its heading hits as
// their own options, indented under a Haarlinie. Every row is an option of the results listbox (the
// lists and items around them are role="none"), not a tab stop: arrow keys
// move `aria-activedescendant` on the input instead.
function SearchResultItem({
	hit,
	hitDomId,
	hitActive,
	subResultDomIds,
	activeSubResultIndex,
}: SearchResultItemProps) {
	const origin = originOf(hit)

	function handleSelect() {
		searchDialogHandle.close()
	}

	return (
		<li role="none">
			<Link
				id={hitDomId}
				href={hit.url}
				role="option"
				tabIndex={-1}
				aria-selected={hitActive}
				data-active={hitActive || undefined}
				onClick={handleSelect}
				className={cn(ROW_CLASS_NAME, 'px-3 py-2.5')}
			>
				{(hit.type || origin) && (
					<span className="flex items-baseline gap-2">
						{hit.type && <Badge variant="outline">{hit.type}</Badge>}
						{origin && <span className="font-mono text-xs text-muted-foreground">{origin}</span>}
					</span>
				)}
				<span className="font-heading text-xl text-foreground sm:text-2xl">{hit.title}</span>
				<SearchExcerpt html={hit.excerpt} />
			</Link>
			{hit.subResults.length > 0 && (
				<ul role="none" className="ml-3 flex flex-col gap-1 border-l border-border pl-3">
					{hit.subResults.map((subResult, index) => (
						<li key={subResult.url} role="none">
							<Link
								id={subResultDomIds[index]}
								href={subResult.url}
								role="option"
								tabIndex={-1}
								aria-selected={index === activeSubResultIndex}
								data-active={index === activeSubResultIndex || undefined}
								onClick={handleSelect}
								className={cn(ROW_CLASS_NAME, 'px-3 py-2')}
							>
								<span className="font-sans text-sm font-medium text-foreground">
									{t('search.headingHit', {
										title: hit.werk ? ueberschriftTitel(subResult.title) : subResult.title,
									})}
								</span>
								<SearchExcerpt html={subResult.excerpt} />
							</Link>
						</li>
					))}
				</ul>
			)}
		</li>
	)
}

export { SearchResultItem }
