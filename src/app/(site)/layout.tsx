import { SiteShell } from '@/components/layout/site-shell'
import { contentGraph } from '@/lib/content'

// Every route gets the site Header and Footer here, in one place, except a
// Station page's (issue #120): its own Rundgang-Leiste takes their place, so
// the Station route (src/app/wissensstadt/rundgaenge/[rundgang]/[position]/page.tsx) sits
// outside this route group. The catch-all (src/app/[[...slug]]/page.tsx)
// also sits outside it, for the same reason: its one `station` case (a
// localized Station URL, ADR-0001) must skip SiteShell too, and a layout
// cannot skip wrapping for a single case under it.
//
// A layout can't see which page it wraps, but every route in this group serves
// an area of the Wissensstadt, so its Startseite stands for all of them.
export default function SiteLayout({ children }: LayoutProps<'/'>) {
	return <SiteShell documentId={contentGraph().areaIds.start}>{children}</SiteShell>
}
