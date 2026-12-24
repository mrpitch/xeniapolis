// The part of the Inhalts-Leiste that scrolls in itself: the tree, or the hits of a
// search in its place. The lower edge fades out; the padding lets the last line scroll
// clear of it. The scrollbar takes the border token; no utility covers its colour.
const baumFenster =
	'min-h-0 scroll-pb-24 [scrollbar-width:thin] [scrollbar-color:var(--border)_transparent] overflow-y-auto overscroll-contain mask-b-from-[calc(100%-min(6rem,25%))] pr-1 pb-24'

export { baumFenster }
