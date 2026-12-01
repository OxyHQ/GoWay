import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/**
 * The web document shell — **and today it does not ship.**
 *
 * `app.config.js` sets `web.output: 'single'`, and expo-router only renders
 * `+html.tsx` when it is rendering HTML per route: `output: 'static'` or
 * `'server'`. In single-output mode the export writes its own `index.html` from
 * Expo's built-in template, and nothing in this file reaches it. That was
 * measured on this tree, not inferred — `bun run export:web` and then reading
 * `dist/index.html`, which carries Expo's `X-UA-Compatible` and
 * `shrink-to-fit=no` and neither of the `theme-color` entries below, both of
 * which have been sitting here being ignored since the file was written.
 *
 * It is kept, with the note, rather than deleted: the day GoWay wants a
 * crawlable document (`output: 'static'` — the obvious reason being that a
 * place page should have a title in a search result) this file becomes live on
 * that one config change, and everything in it is already right. What must not
 * happen is somebody adding a tag here and believing it shipped.
 *
 * ## So how does the brand reach a browser tab
 *
 * `build:web` (the deploy's build) runs app-preset's `oxy-web-pwa` on the export, which writes into
 * that `index.html` the manifest link (`public/manifest.json`), the
 * apple-touch-icon, the theme-color pair below (passed on its command line) and
 * the service worker registration. Besides that, through the two channels that
 * need no HTML from us, both verified in the export:
 *
 *  - `web.favicon` in `app.config.js`. Expo rasterises it into
 *    `dist/favicon.ico` and injects the one `<link rel="icon">` that the
 *    template does emit. The tab icon IS the GoWay mark.
 *  - `public/apple-touch-icon.png`, at the ROOT of the site. iOS ignores
 *    `rel="icon"` when adding to the home screen and, with no `<link>`
 *    declared, falls back to fetching `/apple-touch-icon.png` — which is
 *    exactly why that file is at the root and not only under `/brand/`. With
 *    nothing there, iOS screenshots the page.
 *
 * The single-output share card lives in public/index.html. Keep the static
 * rendering template below consistent if the app changes output modes.
 */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        {/* Startup fallback; Bloom adopts one entry and becomes the runtime owner. */}
        <meta name="theme-color" content="#e3efff" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#000f1e" media="(prefers-color-scheme: dark)" />

        {/* Preferred over the .ico wherever a browser understands it: the mark
            is a heavy-outlined bubble letter that closes up at 16 CSS px, and
            an SVG lets a 2x display rasterise it at 32 device pixels, where it
            reads. See the limit recorded on `GOWAY_MARK`. */}
        <link rel="icon" type="image/svg+xml" href="/brand/goway-mark.svg" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <meta property="og:image" content="https://goway.to/social-cover.jpg?v=ec71a94b9a" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta
          property="og:image:alt"
          content="A passenger runs toward a bright red bus carrying the blue GoWay emblem."
        />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content="https://goway.to/social-cover.jpg?v=ec71a94b9a" />
        <meta
          name="twitter:image:alt"
          content="A passenger runs toward a bright red bus carrying the blue GoWay emblem."
        />
        <meta property="og:site_name" content="GoWay" />

        <ScrollViewStyleReset />
      </head>
      <body>{children}</body>
    </html>
  );
}
