'use client'

import { usePathname } from 'next/navigation'

import { HeaderMenu } from '@/components/layout/header-menu'
import type { MenuLink } from '@/lib/content'

interface HeaderNavProps {
	menu: readonly MenuLink[]
	hasAreas: boolean
}

// The smallest Client Component in the header (react-component-conventions.md):
// reads the router for the current path, then hands it to HeaderMenu as a
// prop, so HeaderMenu stays a plain function of its props — server-renderable
// and testable without a router context.
function HeaderNav({ menu, hasAreas }: HeaderNavProps) {
	const currentPath = usePathname()
	return (
		<HeaderMenu
			menu={menu}
			currentPath={currentPath}
			hasAreas={hasAreas}
			linkClassName="px-1.5 xl:px-2"
		/>
	)
}

export { HeaderNav }
