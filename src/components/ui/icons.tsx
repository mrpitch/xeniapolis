import ArrowDown01Icon from '@hugeicons/core-free-icons/ArrowDown01Icon'
import ArrowDown02Icon from '@hugeicons/core-free-icons/ArrowDown02Icon'
import ArrowExpandIcon from '@hugeicons/core-free-icons/ArrowExpandIcon'
import ArrowLeft01Icon from '@hugeicons/core-free-icons/ArrowLeft01Icon'
import ArrowLeft02Icon from '@hugeicons/core-free-icons/ArrowLeft02Icon'
import ArrowRight01Icon from '@hugeicons/core-free-icons/ArrowRight01Icon'
import ArrowRight02Icon from '@hugeicons/core-free-icons/ArrowRight02Icon'
import ArrowShrink02Icon from '@hugeicons/core-free-icons/ArrowShrink02Icon'
import ArrowUp02Icon from '@hugeicons/core-free-icons/ArrowUp02Icon'
import Cancel01Icon from '@hugeicons/core-free-icons/Cancel01Icon'
import ComputerIcon from '@hugeicons/core-free-icons/ComputerIcon'
import GithubIcon from '@hugeicons/core-free-icons/GithubIcon'
import Menu01Icon from '@hugeicons/core-free-icons/Menu01Icon'
import Menu02Icon from '@hugeicons/core-free-icons/Menu02Icon'
import MinusSignIcon from '@hugeicons/core-free-icons/MinusSignIcon'
import Moon02Icon from '@hugeicons/core-free-icons/Moon02Icon'
import PlusSignIcon from '@hugeicons/core-free-icons/PlusSignIcon'
import Search01Icon from '@hugeicons/core-free-icons/Search01Icon'
import Sun02Icon from '@hugeicons/core-free-icons/Sun02Icon'
import Tick02Icon from '@hugeicons/core-free-icons/Tick02Icon'
import { HugeiconsIcon, type HugeiconsIconProps, type IconSvgElement } from '@hugeicons/react'

// The only file that imports @hugeicons/*. Each icon comes from its own subpath,
// because the package's entry point loads thousands of icons (issue #383). The
// arrows mark movement on buttons and links (Kartei design system, Buttons).
const icons = {
	arrowDown: ArrowDown02Icon,
	arrowExpand: ArrowExpandIcon,
	arrowLeft: ArrowLeft02Icon,
	arrowRight: ArrowRight02Icon,
	arrowShrink: ArrowShrink02Icon,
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
