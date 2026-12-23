import { cn } from 'cn'
import type * as React from 'react'

import { Bildraster } from '@/components/teil/bildraster'
import { MatrixRahmen } from '@/components/teil/matrix-rahmen'
import { picturesOf } from '@/components/teil/pictures-of'
import { t } from '@/lib/dictionary'

interface MatrixProps extends React.ComponentProps<'figure'> {
	titel?: string
}

// Xenia / Werk / Matrix (Figma 37122:10989): a table of the manuscript. A body
// writes its rows as `<tr>`, `<td>` and `<th>`, because a markdown table always
// has a header row, and few of the source's tables do. `border-hidden` keeps the
// outer cell lines from doubling the frame's.
function Matrix({ titel, className, children, ...props }: MatrixProps) {
	if (picturesOf(children)) {
		return (
			<Bildraster titel={titel} className={className} {...props}>
				{children}
			</Bildraster>
		)
	}

	return (
		<figure
			data-slot="matrix"
			data-breite="weit"
			className={cn('flex min-w-0 flex-col gap-3 font-sans text-sm', className)}
			{...props}
		>
			{titel && <figcaption className="font-medium">{titel}</figcaption>}
			<MatrixRahmen label={titel ?? t('teil.matrix.ohneTitel')}>
				<table className="w-full border-collapse border-hidden text-left wrap-normal [&_:is(td,th)]:border [&_:is(td,th)]:px-3 [&_:is(td,th)]:py-2 [&_:is(td,th)]:align-top [&_img]:min-w-40 [&_p+p]:mt-2 [&_th]:bg-muted [&_th]:font-medium">
					<tbody>{children}</tbody>
				</table>
			</MatrixRahmen>
		</figure>
	)
}

export { Matrix }
