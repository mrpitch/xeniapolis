import { cn } from 'cn'

import { buttonVariants } from '@/components/ui/button'

// The text link with an arrow of the Atelier, as a WerkLink and as a SatzLink.
const WERK_LINK_CLASS = cn(
	buttonVariants({ variant: 'link', size: 'sm' }),
	'h-11 self-start border-x-0 px-0 text-sm has-data-[icon=inline-end]:pr-0 md:h-7',
)

export { WERK_LINK_CLASS }
