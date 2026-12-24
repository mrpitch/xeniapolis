import {
	ArrowDown01Icon,
	ArrowDown02Icon,
	ArrowExpandIcon,
	ArrowLeft01Icon,
	ArrowLeft02Icon,
	ArrowRight01Icon,
	ArrowRight02Icon,
	ArrowUp02Icon,
	Cancel01Icon,
	ComputerIcon,
	GithubIcon,
	Menu01Icon,
	Menu02Icon,
	MinusSignIcon,
	Moon02Icon,
	PlusSignIcon,
	Search01Icon,
	Sun02Icon,
	Tick02Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon, type HugeiconsIconProps, type IconSvgElement } from '@hugeicons/react'

// The only file that imports @hugeicons/*. The arrows mark movement on
// buttons and links (Kartei design system, Buttons).
const icons = {
	arrowDown: ArrowDown02Icon,
	arrowExpand: ArrowExpandIcon,
	arrowLeft: ArrowLeft02Icon,
	arrowRight: ArrowRight02Icon,
	arrowUp: ArrowUp02Icon,
	check: Tick02Icon,
	chevronDown: ArrowDown01Icon,
	chevronLeft: ArrowLeft01Icon,
	chevronRight: ArrowRight01Icon,
	computer: ComputerIcon,
	github: GithubIcon,
	menu: Menu01Icon,
	menuLeft: Menu02Icon,
	minusSign: MinusSignIcon,
	moon: Moon02Icon,
	plusSign: PlusSignIcon,
	search: Search01Icon,
	sun: Sun02Icon,
	x: Cancel01Icon,
} satisfies Record<string, IconSvgElement>

type IconType = keyof typeof icons

function Icon({
	iconName,
	strokeWidth = 2,
	...props
}: Omit<HugeiconsIconProps, 'icon'> & { iconName: IconType }) {
	const hasAccessibleName = Object.keys(props).some(
		(key) => key.startsWith('aria-') || key === 'role' || key === 'title',
	)
	return (
		<HugeiconsIcon
			icon={icons[iconName]}
			strokeWidth={strokeWidth}
			{...(hasAccessibleName ? {} : { 'aria-hidden': true })}
			{...props}
		/>
	)
}

export { Icon, type IconType }
