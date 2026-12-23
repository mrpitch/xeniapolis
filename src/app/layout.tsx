import '@/lib/styles/globals.css'

import { cn } from 'cn'
import type { Metadata } from 'next'

import { ThemeProvider } from '@/components/utils/theme-provider'
import {
	CONTENT_DIR_META_NAME,
	contentGraph,
	REAL_CONTENT_DIR,
	resolveContentDir,
	siteWordmark,
} from '@/lib/content'
import { firstPaintScript } from '@/lib/reading-state'
import { heading, mono, sans, serif } from '@/lib/styles/fonts'

export function generateMetadata(): Metadata {
	const { site, getHeader } = contentGraph()
	const contentDir = resolveContentDir(process.cwd())
	return {
		metadataBase: new URL(site.baseUrl),
		title: {
			template: `%s · ${site.name}`,
			// Every document's page sets its own title, so only the 404 page falls
			// back to this one.
			default: siteWordmark(site.name, getHeader(undefined).tagline),
		},
		// A build from another content directory is marked, so the deploy can refuse it.
		...(contentDir !== REAL_CONTENT_DIR && { other: { [CONTENT_DIR_META_NAME]: contentDir } }),
	}
}

// The site Header and Footer are not here: a Station page (issue #120) has
// its own Rundgang-Leiste instead, and a single root layout wraps every
// route, so neither can live here unconditionally. The (site) route group's
// layout.tsx wraps every other route with SiteShell instead (issue #139).
export default function RootLayout({ children }: LayoutProps<'/'>) {
	const { areaIds } = contentGraph()

	return (
		<html
			lang="de"
			// next-themes sets the `dark` class on <html> before React hydrates.
			suppressHydrationWarning
			className="h-full antialiased"
		>
			<head>
				{/* Blocking inline script, before first paint (issue #195): sets
				data-returning on <html> when the reading-state module finds stored
				progress, so CSS shows Erstbesuch or Wiederkehr with no flash. */}
				<script dangerouslySetInnerHTML={{ __html: firstPaintScript(areaIds) }} />
			</head>
			{/* Font variables belong on <body>: docs/reference/design/font-system.md */}
			<body
				className={cn(
					sans.variable,
					serif.variable,
					heading.variable,
					mono.variable,
					'flex min-h-full flex-col',
				)}
			>
				<ThemeProvider
					attribute="class"
					defaultTheme="system"
					enableSystem
					disableTransitionOnChange
				>
					{children}
				</ThemeProvider>
			</body>
		</html>
	)
}
