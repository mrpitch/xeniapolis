---
type: reference
title: Icon registry
description: Icons render through the typed <Icon iconName="..." /> wrapper in src/components/ui/icons.tsx; @hugeicons/react and @hugeicons/core-free-icons are imported nowhere else, and ESLint enforces it.
tags: [icons, components, hugeicons, eslint]
status: stable
last_reviewed: 2026-12-30
authoritative: true
---

# Icon registry

`src/components/ui/icons.tsx` is the only file that imports `@hugeicons/react` and `@hugeicons/core-free-icons`. Everything else renders icons through `Icon`:

```tsx
import { Icon } from '@/components/ui/icons'

;<Icon iconName="arrowRight" className="size-4" />
```

`iconName` is typed as `IconType`, the keys of the registry, so an unknown name is a type error. All other props are Hugeicons' `HugeiconsIconProps` minus `icon` (`className`, `size`, `strokeWidth`, `aria-*` …). `Icon` defaults `strokeWidth` to `2` and sets `aria-hidden="true"` unless the props carry an accessible name (`aria-*`, `role` or `title`), matching Lucide's old defaults so nothing changes visibly.

## Registering an icon

Two lines in `icons.tsx`: the import from the icon's own subpath, `@hugeicons/core-free-icons/<HugeiconsName>`, and an entry in `icons`. Don't import from `@hugeicons/core-free-icons` itself, because its entry point loads thousands of icons, and every test file that renders an `Icon` would load them too.

```tsx
import ArrowDown02Icon from '@hugeicons/core-free-icons/ArrowDown02Icon'
import ArrowLeft02Icon from '@hugeicons/core-free-icons/ArrowLeft02Icon'
import ArrowRight02Icon from '@hugeicons/core-free-icons/ArrowRight02Icon'
import Tick02Icon from '@hugeicons/core-free-icons/Tick02Icon'
import type { IconSvgElement } from '@hugeicons/react'

const icons = {
	arrowDown: ArrowDown02Icon,
	arrowLeft: ArrowLeft02Icon,
	arrowRight: ArrowRight02Icon,
	check: Tick02Icon,
} satisfies Record<string, IconSvgElement>
```

| Hugeicons name     | Registry key | Rule                                                                                                         |
| ------------------ | ------------ | ------------------------------------------------------------------------------------------------------------ |
| `ArrowRight02Icon` | `arrowRight` | camelCase of the Hugeicons name, dropping the `Icon` suffix and its numeric style variant                    |
| `GithubIcon`       | `github`     | camelCase of the Hugeicons name, dropping the `Icon` suffix                                                  |
| `Sun02Icon`        | `sun`        | A plain alias when picking among style variants (`01`/`02`/…); keep whichever looks like the old Lucide icon |

Hugeicons ships several stroke variants per concept (`ArrowRight01Icon` is a bare chevron, `ArrowRight02Icon` is a stemmed arrow with a head). Pick the variant that matches the icon's previous Lucide look; the registry's own choices in `icons.tsx` are the precedent.

## Enforcement

`restrictions/icon-registry-imports` in `eslint.config.mjs` rejects `@hugeicons/react`, `@hugeicons/core-free-icons` and their subpaths everywhere except `src/components/ui/icons.tsx`. `pnpm lint` and the pre-commit hook fail on a direct import.

The shadcn CLI and the Pro Blocks registry always write `import { HugeiconsIcon } from '@hugeicons/react'` and `import { ICON } from '@hugeicons/core-free-icons'` into the files they install; that is the CLI's template, not a setting. Swapping those imports for `<Icon>` is part of every install: [How to add a shadcn component or Pro Block](../../how-to/how-to-add-a-shadcn-component.md).

## Icons inside controls

base-nova buttons adjust their padding for an icon marked with `data-icon`:

```tsx
<Button variant="ghost">
	Wege durch dieses Viertel
	<Icon iconName="arrowDown" data-icon="inline-end" />
</Button>
```

An icon without visible text next to it needs an accessible name on its control (`aria-label` on the button). A decorative icon next to text needs nothing; `Icon` sets `aria-hidden="true"` by default.

## Related

- [Component blueprint](./component-blueprint.md)
- [shadcn setup](./shadcn-setup.md)
