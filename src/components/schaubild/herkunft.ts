import { blickpunktAnchor, blickpunktOfHash } from './blickpunkt-anchor'

// Where the reader left a Lesegang for another Schaubild (issue #370). The address has it:
// `?von=der-plan&von-blickpunkt=3`. The slug is enough, because it is unique within a Werk.
interface Herkunft {
	readonly slug: string
	// The Blickpunkt, from 1.
	readonly nummer: number
}

const SLUG_KEY = 'von'
const NUMMER_KEY = 'von-blickpunkt'

// A Schaubild a way back can lead to: one with a Lesegang.
interface HerkunftZiel {
	readonly url: string
	readonly title: string
	// How many Blickpunkte it has.
	readonly count: number
}

function wholeAddress({ pathname, search, hash }: Location): string {
	return pathname + search + hash
}

// The path of the Schaubilder of a Werk, and the slug of one of them.
function splitPath(path: string) {
	const end = path.lastIndexOf('/')
	return { parent: path.slice(0, end), slug: path.slice(end + 1) }
}

function parse(address: string) {
	// Only the parts of the address count, so any origin will do.
	return new URL(address, 'https://schaubild.invalid')
}

function herkunftOf({ searchParams }: URL): Herkunft | undefined {
	const slug = searchParams.get(SLUG_KEY)
	const nummer = searchParams.get(NUMMER_KEY)
	return slug && nummer && /^\d+$/.test(nummer) ? { slug, nummer: Number(nummer) } : undefined
}

// `url`, a link on the Schaubild at the address `here`, with the Blickpunkt the reader leaves by
// it. Without one in view the origin goes on, so the way back outlasts a second Schaubild. A link
// that leaves the Schaubilder of the Werk stays as it is. `here` is '' before hydration.
function withHerkunft(url: string, here: string): string {
	const current = parse(here)
	const { parent, slug } = splitPath(current.pathname)
	const target = parse(url)
	const targetPath = splitPath(target.pathname)
	if (targetPath.parent !== parent) return url

	const nummer = blickpunktOfHash(current.hash)
	const left = nummer === undefined ? herkunftOf(current) : { slug, nummer }
	if (!left || left.slug === targetPath.slug) return url
	const query = new URLSearchParams({ [SLUG_KEY]: left.slug, [NUMMER_KEY]: String(left.nummer) })
	return `${target.pathname}?${query}${target.hash}`
}

// The same for a link that leads back: on the Schaubild of origin it opens the Blickpunkt the
// reader left there. The Schaubild in view keeps its address.
function returnAddress(url: string, here: string): string {
	const current = parse(here)
	if (url === current.pathname) return here
	const herkunft = herkunftOf(current)
	const own = splitPath(current.pathname)
	const target = splitPath(url)
	const isOrigin = target.parent === own.parent && target.slug === herkunft?.slug
	return withHerkunft(isOrigin ? `${url}#${blickpunktAnchor(herkunft.nummer)}` : url, here)
}

// The one of these Schaubilder the reader came from, with the Blickpunkt they left there.
function originIn(ziele: readonly HerkunftZiel[], here: string) {
	const herkunft = herkunftOf(parse(here))
	const ziel = ziele.find(({ url }) => splitPath(url).slug === herkunft?.slug)
	if (!herkunft || !ziel || herkunft.nummer < 1 || herkunft.nummer > ziel.count) return undefined
	return { ...ziel, nummer: herkunft.nummer }
}

export { type HerkunftZiel, originIn, returnAddress, wholeAddress, withHerkunft }
