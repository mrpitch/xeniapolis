'use client'

import Link from 'next/link'
import type * as React from 'react'

import { returnAddress, wholeAddress, withHerkunft } from '@/components/schaubild/herkunft'
import { useAddress } from '@/lib/hooks/use-address'

interface SchaubildLinkProps extends React.ComponentProps<typeof Link> {
	href: string
	// Leads back to the Blickpunkt the reader left, if they came from there.
	isReturn?: boolean
}

// A link from one Schaubild to another. It takes along where the reader left the Lesegang
// (issue #370). Without JavaScript it is the plain link.
function SchaubildLink({ href, isReturn = false, ...props }: SchaubildLinkProps) {
	const here = useAddress(wholeAddress, '')
	const address = isReturn ? returnAddress(href, here) : withHerkunft(href, here)
	return <Link data-slot="schaubild-link" href={address} {...props} />
}

export { SchaubildLink }
