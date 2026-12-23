import { URL_FUNCTION } from '../lib/url-function'

type Result = { uri?: string; statusCode?: number; headers?: { location: { value: string } } }

// Runs the Function the way CloudFront does: `uri` holds the path only, and
// `rawQueryString()` returns the query as sent, or undefined without a `?`.
function answer(address: string): string {
	const handler = new Function(`${URL_FUNCTION}; return handler;`)() as (event: object) => Result
	const queryStart = address.indexOf('?')
	const uri = queryStart === -1 ? address : address.slice(0, queryStart)
	const query = queryStart === -1 ? undefined : address.slice(queryStart + 1)
	const result = handler({ request: { uri, rawQueryString: () => query } })
	return result.statusCode
		? `${result.statusCode} ${result.headers?.location.value}`
		: `serve ${result.uri}`
}

describe('CloudFront Function (ADR-0007)', () => {
	test.each([
		// Old areas move behind /wissensstadt
		['/stadt', '301 /wissensstadt/stadt'],
		['/stadt/zentrum', '301 /wissensstadt/stadt/zentrum'],
		['/stadt/markt/kapitel-1/2', '301 /wissensstadt/stadt/markt/kapitel-1/2'],
		['/rundgaenge/erster-rundgang/3', '301 /wissensstadt/rundgaenge/erster-rundgang/3'],
		['/themen/xenia', '301 /wissensstadt/themen/xenia'],
		['/bibliothek/aufsatz', '301 /wissensstadt/bibliothek/aufsatz'],
		['/chronik/cebit-95', '301 /wissensstadt/chronik/cebit-95'],
		['/mitwirkende/helmut-volkmann', '301 /wissensstadt/mitwirkende/helmut-volkmann'],

		// The misspelled prefix
		['/wissenstadt', '301 /wissensstadt'],
		['/wissenstadt/stadt/zentrum', '301 /wissensstadt/stadt/zentrum'],

		// The Startseite, until the Landingpage is released
		['/', '302 /wissensstadt'],

		// A trailing slash goes in the same hop
		['/stadt/', '301 /wissensstadt/stadt'],
		['/stadt/zentrum/', '301 /wissensstadt/stadt/zentrum'],
		['/wissenstadt/', '301 /wissensstadt'],
		['/wissenstadt/themen/xenia/', '301 /wissensstadt/themen/xenia'],

		// Query strings and encoded characters stay as sent
		['/stadt/zentrum?a=1&b=2&a=3', '301 /wissensstadt/stadt/zentrum?a=1&b=2&a=3'],
		[
			'/themen/?q=B%C3%BCrger%26Stadt+x&leer',
			'301 /wissensstadt/themen?q=B%C3%BCrger%26Stadt+x&leer',
		],
		['/wissenstadt?v=1.2', '301 /wissensstadt?v=1.2'],
		['/?ref=a%20b', '302 /wissensstadt?ref=a%20b'],
		['/stadt/b%C3%BCrger', '301 /wissensstadt/stadt/b%C3%BCrger'],

		// Files are served, never redirected
		['/_next/static/chunk.js', 'serve /_next/static/chunk.js'],
		['/_next/static/media/karte.png', 'serve /_next/static/media/karte.png'],
		['/stadt/zentrum.txt', 'serve /stadt/zentrum.txt'],
		['/sitemap.xml', 'serve /sitemap.xml'],
		['/pagefind/pagefind.js', 'serve /pagefind/pagefind.js'],
		['/pagefind/index/de_1.pf_index', 'serve /pagefind/index/de_1.pf_index'],
		['/index.html', 'serve /index.html'],
		['/a.b/', 'serve /a.b.html'],

		// Clean URLs map to flat files
		['/wissensstadt', 'serve /wissensstadt.html'],
		['/wissensstadt/', 'serve /wissensstadt.html'],
		['/wissensstadt/stadt/zentrum', 'serve /wissensstadt/stadt/zentrum.html'],
		['/wissensstadt/stadt/zentrum?a=1', 'serve /wissensstadt/stadt/zentrum.html'],
		['/atelier-fuer-innovationen', 'serve /atelier-fuer-innovationen.html'],
		['/impressum', 'serve /impressum.html'],
		['/sitemap', 'serve /sitemap.html'],

		// Only whole first segments count
		['/stadtplan', 'serve /stadtplan.html'],
		['/themenwelt/stadt', 'serve /themenwelt/stadt.html'],
		['/wissenstadtplan', 'serve /wissenstadtplan.html'],
		['/impressum/stadt', 'serve /impressum/stadt.html'],
	])('%s → %s', (address, expected) => {
		expect(answer(address)).toBe(expected)
	})
})
