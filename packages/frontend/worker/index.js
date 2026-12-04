/**
 * goway.to's Worker: the web pages in front of the map origin.
 *
 * `/map/*` is `@goway/map-service`, unchanged. Everything else that reaches
 * this script is either `/` (run worker first, `wrangler.toml`) or an address
 * with no file behind it, because with `not_found_handling = "none"` the asset
 * pipeline answers every file it has on its own and hands the misses here:
 *
 *  - `/` is the shell written as the home page (`document.js`);
 *  - an address `app/` has a screen for (`routes.js`) is the shell, `noindex`;
 *  - anything else is a 404, never the shell.
 *
 * `public/_headers` still applies to what comes out of `env.ASSETS`.
 *
 * Only a default export: workerd refuses a named export that is not a function
 * or an object (see the note at the end of `map-service/src/index.js`).
 */
import mapOrigin from '../../map-service/src/index.js';

import { NOT_FOUND_PAGE, renderHome, renderScreen } from './document.js';
import { isAppRoute } from './routes.js';

const HTML = 'text/html; charset=utf-8';
/** A last path segment with an extension asks for a file, not a page. */
const FILE_PATH = /\.[a-z0-9]+$/i;

/** The export's `index.html`, rewritten for this address. */
async function shell(request, env, url, { render, indexable }) {
  // A fresh request: the visitor's validators describe the page, not the shell.
  const asset = await env.ASSETS.fetch(new Request(new URL('/', url)));
  if (!asset.ok) return asset;
  const headers = new Headers(asset.headers);
  for (const name of ['content-encoding', 'content-length', 'etag']) headers.delete(name);
  headers.set('content-type', HTML);
  if (!indexable) headers.set('x-robots-tag', 'noindex, nofollow');
  const html = render(await asset.text());
  return new Response(request.method === 'HEAD' ? null : html, { status: 200, headers });
}

function notFound(request, pathname) {
  const file = FILE_PATH.test(pathname);
  const body = file ? 'Not Found' : NOT_FOUND_PAGE;
  return new Response(request.method === 'HEAD' ? null : body, {
    status: 404,
    headers: {
      'content-type': file ? 'text/plain; charset=utf-8' : HTML,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'x-robots-tag': 'noindex, nofollow',
    },
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname } = url;
    const reads = request.method === 'GET' || request.method === 'HEAD';

    // The map origin also answers preflights and refuses writes.
    if (!reads || pathname.startsWith('/map/')) return mapOrigin.fetch(request, env, ctx);

    if (pathname === '/') return shell(request, env, url, { render: renderHome, indexable: true });
    if (isAppRoute(pathname)) {
      return shell(request, env, url, { render: renderScreen, indexable: false });
    }

    const asset = await env.ASSETS.fetch(request);
    return asset.status === 404 ? notFound(request, pathname) : asset;
  },
};
