interface SearchExcerptProps {
	html: string
}

// Pagefind's own excerpt HTML: text it already indexed from this site's own
// build, with <mark> around the matched words, styled by the [&_mark] classes
// here (SemiBold Graphit, no highlight colour). 17px is the Source Text
// Rule's teaser minimum for Literata (kartei-design-system.md), not on the
// text-* scale.
function SearchExcerpt({ html }: SearchExcerptProps) {
	return (
		<span
			className="font-serif text-[17px] text-muted-foreground [&_mark]:bg-transparent [&_mark]:font-semibold [&_mark]:text-foreground"
			dangerouslySetInnerHTML={{ __html: html }}
		/>
	)
}

export { SearchExcerpt }
