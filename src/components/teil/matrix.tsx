import { cn } from 'cn'
import * as React from 'react'

import { Bildraster } from '@/components/teil/bildraster'
import { dropSpacers } from '@/components/teil/drop-spacers'
import { MatrixRahmen } from '@/components/teil/matrix-rahmen'
import { openPictures } from '@/components/teil/open-pictures'
import { picturesOf } from '@/components/teil/pictures-of'
import { t } from '@/lib/dictionary'

interface MatrixProps extends React.ComponentProps<'figure'> {
	titel?: string
	// Its position among the tables without a title, from numberMatrizen. A body never
	// writes it.
	nummer?: number
}

// Ends the text of every header cell with a space. Pagefind sets a break after a
// `<td>` but not after a `<th>`, so a header row would be indexed as one long word
// and none of its words found (issue #324).
function separateHeaderCells(children: React.ReactNode): React.ReactNode {
	return React.Children.map(children, (child) => {
		if (!React.isValidElement<React.PropsWithChildren>(child)) return child
		if (child.type === 'th') return React.cloneElement(child, undefined, child.props.children, ' ')
		if (child.type !== 'tr') return child
		return React.cloneElement(child, undefined, separateHeaderCells(child.props.children))
	})
}

// Xenia / Werk / Matrix (Figma 37122:10989): a table of the manuscript. A body
// writes its rows as `<tr>`, `<td>` and `<th>`, because a markdown table always
// has a header row, and few of the source's tables do. `border-hidden` keeps the
// outer cell lines from doubling the frame's.
function Matrix({ titel, nummer, className, children, ...props }: MatrixProps) {
	if (picturesOf(children)) {
		return (
			<Bildraster titel={titel} className={className} {...props}>
				{children}
			</Bildraster>
		)
	}

	const ohneTitel =
		nummer === undefined ? t('teil.matrix.ohneTitel') : t('teil.matrix.ohneTitelNummer', { nummer })

	return (
		<figure
			data-slot="matrix"
			data-breite="weit"
			className={cn('flex min-w-0 flex-col gap-3 font-sans text-sm', className)}
			{...props}
		>
			{titel && <figcaption className="font-medium">{titel}</figcaption>}
			<MatrixRahmen label={titel ?? ohneTitel}>
				<table className="w-full border-collapse border-hidden text-left wrap-normal [&_:is(td,th)]:border [&_:is(td,th)]:px-3 [&_:is(td,th)]:py-2 [&_:is(td,th)]:align-top [&_img]:min-w-40 [&_p+p]:mt-2 [&_th]:bg-muted [&_th]:font-medium">
					<tbody>{separateHeaderCells(openPictures(dropSpacers(children)))}</tbody>
				</table>
			</MatrixRahmen>
		</figure>
	)
}

export { Matrix }
