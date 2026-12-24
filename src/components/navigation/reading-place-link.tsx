'use client'

import Link from 'next/link'
import type * as React from 'react'

import { rememberPlace } from '@/lib/reading-place'

// A link to another page that keeps where the reader was, so that Back from there
// returns to it on a Leseseite (useReturnToPlace). On other pages the browser does
// that alone, and the kept place is never read.
function ReadingPlaceLink(props: Omit<React.ComponentProps<typeof Link>, 'onNavigate'>) {
	function handleNavigate() {
		rememberPlace()
	}

	return <Link data-slot="reading-place-link" {...props} onNavigate={handleNavigate} />
}

export { ReadingPlaceLink }
