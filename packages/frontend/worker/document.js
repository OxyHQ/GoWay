/**
 * What goway.to serves as HTML beyond the export's one `index.html`: the home
 * page's head and its words (readable without the app), the same shell marked
 * `noindex` for every other screen, and the 404 page.
 *
 * Every claim here is one the README or the app makes today. Change it with the
 * product, and move `HOME_UPDATED` (and `public/sitemap.xml`) when the words do.
 */
import { FOOTER_EN, SITE_LINKS } from '../lib/messages/footer.ts';

export const SITE = 'https://goway.to';
export const HOME_URL = `${SITE}/`;
/** The sitemap's <lastmod> for the home page. */
export const HOME_UPDATED = '2026-12-04';

export const HOME_TITLE = 'GoWay: open map, place search and directions';
export const HOME_DESCRIPTION =
  "GoWay is Oxy's open map. Search places and addresses and get walking, cycling and driving directions, without signing in.";

const HOME_HEADING = "GoWay, Oxy's open map";
const HOME_INTRO =
  "GoWay is Oxy's open map and geographic platform, built for web, iOS and Android. This page is the map itself: it opens in your browser, and you can browse it, search it and ask it for directions without signing in.";
const HOME_SECTIONS = [
  {
    title: 'Search places and addresses',
    text: 'Type a place or an address to find it on the map, or search the area you are looking at. Open a place to read its details and reviews. Where GoWay covers a public transport operator, a place also shows the stops nearby and their next departures.',
  },
  {
    title: 'Get directions',
    text: "Plan a route on foot, by bike or by car. A route on GoWay is always a routing engine's answer: when no engine can work it out, GoWay says so instead of drawing a line.",
  },
  {
    title: 'Save the places you want to keep',
    text: 'Sign in with your Oxy account to save places into private lists that only you can see.',
  },
  {
    title: 'Your location stays yours',
    text: 'GoWay asks for your location only when you use something that needs it, such as centring the map on you or starting directions from where you are.',
  },
  {
    title: 'Build with GoWay',
    text: "Developers can use the Maps SDK (@goway.to/maps) to put the map in a React or React Native app, the GoWay SDK (@goway.to/sdk) for places, search, geocoding and routing, GoWay's published map styles and tiles, and the HTTP API.",
  },
];

const JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': 'https://oxy.so/#organization',
      name: 'Oxy',
      url: 'https://oxy.so/',
    },
    {
      '@type': 'WebSite',
      '@id': `${HOME_URL}#website`,
      name: 'GoWay',
      url: HOME_URL,
      description: HOME_DESCRIPTION,
      publisher: { '@id': 'https://oxy.so/#organization' },
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${HOME_URL}#app`,
      name: 'GoWay',
      url: HOME_URL,
      description: HOME_DESCRIPTION,
      applicationCategory: 'TravelApplication',
      operatingSystem: 'Web, iOS, Android',
      publisher: { '@id': 'https://oxy.so/#organization' },
    },
  ],
};

const escapeHtml = (value) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * The share image and its Twitter card are in `public/index.html`, on every
 * page; these are the rest of the home page's head.
 *
 * The `seo-prerender-hide` style prevents the prerendered SEO markup from
 * flashing on the screen when a JS-enabled browser boots the app: the style
 * hides `#static-page` by default, and the `<noscript>` inside it makes it
 * visible again for crawlers that parse the static HTML without executing JS.
 */
function homeHead() {
  const title = escapeHtml(HOME_TITLE);
  const description = escapeHtml(HOME_DESCRIPTION);
  return [
    '<style id="seo-prerender-hide">#static-page{display:none!important}</style>',
    '<noscript><style>#static-page{display:flex!important}</style></noscript>',
    `<meta name="description" content="${description}">`,
    `<link rel="canonical" href="${HOME_URL}">`,
    '<meta property="og:site_name" content="GoWay">',
    `<meta property="og:url" content="${HOME_URL}">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    '<meta property="og:locale" content="en_US">',
    `<meta name="twitter:title" content="${title}">`,
    `<meta name="twitter:description" content="${description}">`,
    // `<` can never close the tag early.
    `<script type="application/ld+json">${JSON.stringify(JSON_LD).replace(/</g, '\\u003c')}</script>`,
  ].join('');
}

/** The ecosystem links, plain anchors with no `rel`: the hydrated footer carries the same ones. */
function homeFooter() {
  const links = SITE_LINKS.map(
    ({ href, labelKey }) => `<a href="${href}">${escapeHtml(FOOTER_EN[labelKey])}</a>`,
  ).join(' · ');
  return `<footer>${links}</footer>`;
}

/**
 * It sits inside `#root`, so React replaces it when the app mounts. The
 * export's reset stops the body scrolling, so this scrolls itself.
 */
function homeBody() {
  const sections = HOME_SECTIONS.map(
    ({ title, text }) => `<h2>${escapeHtml(title)}</h2>\n<p>${escapeHtml(text)}</p>`,
  ).join('\n');
  return `<main id="static-page"><style>
#static-page{flex:1;overflow-y:auto;padding:40px 24px;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.6;background:#e3efff;color:#000f1e}
#static-page>*{max-width:640px;margin-left:auto;margin-right:auto}
#static-page h1{font-size:32px;line-height:1.2}
#static-page h2{font-size:20px;margin-top:28px;margin-bottom:4px}
#static-page a{color:inherit}
@media (prefers-color-scheme:dark){#static-page{background:#000f1e;color:#e3efff}}
</style>
<h1>${escapeHtml(HOME_HEADING)}</h1>
<p>${escapeHtml(HOME_INTRO)}</p>
${sections}
<p><a href="/attribution">Map data and credits</a> · <a href="https://github.com/OxyHQ/GoWay/tree/main/docs/developers">Developer documentation</a></p>
${homeFooter()}
</main>`;
}

/** The export's shell as the home page. */
export function renderHome(shell) {
  // Replacer functions: `$` in a replacement string is a pattern.
  return shell
    .replace(/<title[^>]*>[\s\S]*?<\/title>/i, () => `<title>${escapeHtml(HOME_TITLE)}</title>`)
    .replace(/<meta\s+property="og:title"[^>]*>/i, '')
    .replace(/<\/head>/i, () => `${homeHead()}</head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${homeBody()}</div>`);
}

/** The export's shell as any other screen: it has nothing to list without the app. */
export function renderScreen(shell) {
  return shell.replace(/<\/head>/i, '<meta name="robots" content="noindex, nofollow"></head>');
}

export const NOT_FOUND_PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Page not found · GoWay</title>
<style>body{margin:0;padding:40px 24px;font-family:system-ui,sans-serif;text-align:center;background:#e3efff;color:#000f1e}a{color:inherit}@media (prefers-color-scheme:dark){body{background:#000f1e;color:#e3efff}}</style>
</head>
<body>
<h1>Page not found</h1>
<p><a href="/">Open the GoWay map</a></p>
</body>
</html>
`;
