// The CloudFront Function of the converged phase, as source text: CloudFront runs it on
// every viewer request (runtime cloudfront-js-2.0). The redirects follow the table in
// ADR-0007.
//
// - `/` answers 302: the Landingpage will take that address, and browsers keep a 301.
// - Old addresses answer 301 with the final one, trailing slash dropped in the same hop.
// - A path with a dot is a file (assets, sitemap.xml, search index) and never redirects.
// - The export is flat (`foo.html`, never `foo/index.html`), so a path without a dot gets `.html`.
//   A trailing slash is dropped first, on a dotted path too.
//
// rawQueryString() returns the query as sent. Rebuilding it from request.querystring would
// lose the order of repeated keys.
//
// Keep this file free of imports: scripts/pages-check.mts, outside the cdk
// package, imports it for the redirect rules.
export const URL_FUNCTION = `var MOVED_SEGMENTS = ['stadt', 'rundgaenge', 'themen', 'bibliothek', 'chronik', 'mitwirkende'];

function redirect(request, statusCode, path) {
    var query = request.rawQueryString();
    return {
        statusCode: statusCode,
        headers: { location: { value: query ? path + '?' + query : path } }
    };
}

function handler(event) {
    var request = event.request;
    var uri = request.uri;
    if (uri === '/') {
        return redirect(request, 302, '/wissensstadt');
    }
    var path = uri.endsWith('/') ? uri.slice(0, -1) : uri;
    if (!uri.includes('.')) {
        var firstSegment = path.split('/')[1];
        if (firstSegment === 'wissenstadt') {
            return redirect(request, 301, '/wissensstadt' + path.slice('/wissenstadt'.length));
        }
        if (MOVED_SEGMENTS.includes(firstSegment)) {
            return redirect(request, 301, '/wissensstadt' + path);
        }
    }
    if (uri.endsWith('/') || !uri.includes('.')) {
        request.uri = path + '.html';
    }
    return request;
}`
