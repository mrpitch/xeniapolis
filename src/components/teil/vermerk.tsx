import { cn } from 'cn'
import type * as React from 'react'

interface VermerkProps extends React.ComponentProps<'span'> {
	kennzeichnung: string
	// A link below the sentence.
	action?: React.ReactNode
}

// Xenia / Werk / Hinweis (Figma 37121:10855; the glossary keeps "Hinweis" for a
// Viertel's link): a neutral note from the site about
// the source, set apart by a dashed frame. Built of spans, because a body can
// put it inside a paragraph (Luecke).
function Vermerk({ kennzeichnung, action, className, children, ...props }: VermerkProps) {
	return (
		<span
			data-slot="vermerk"
			className={cn(
				'flex flex-col gap-1 rounded-lg border border-dashed border-muted-foreground p-4 font-sans text-sm md:px-5',
				className,
			)}
			{...props}
		>
			<span className="font-medium text-foreground">{kennzeichnung}</span>
			<span className="text-muted-foreground">{children}</span>
			{action}
		</span>
	)
}

export { Vermerk }
