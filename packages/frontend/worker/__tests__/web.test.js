/**
 * The web half of goway.to's Worker, without a Workers runtime: `env.ASSETS` is
 * the committed `public/` plus its `index.html` template, answering a miss with
 * a 404 as `not_found_handling = "none"` does.
 */
import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import worker from '../index.js';
import { HOME_DESCRIPTION, HOME_TITLE, HOME_UPDATED, HOME_URL } from '../document.js';
import { ROUTES } from '../routes.js';

const FRONTEND = join(import.meta.dir, '../..');
const read = (file) => readFileSync(join(FRONTEND, file), 'utf8');

const SHELL = read('public/index.html')
  .replace('%LANG_ISO_CODE%', 'en')
  .replace('%WEB_TITLE%', 'GoWay');

const env = {
  ASSETS: {
    async fetch(request) {
      const { pathname } = new URL(request.url);
      if (pathname === '/') {
        return new Response(SHELL, {
          headers: { 'content-type': 'text/html; charset=utf-8', etag: '"shell"' },
        });
      }
      const file = join(FRONTEND, 'public', pathname);
      if (!existsSync(file) || !statSync(file).isFile()) {
        return new Response(null, { status: 404 });
      }
      return new Response(readFileSync(file));
    },
  },
};

const get = (path, init) =>
  worker.fetch(new Request(`https://goway.to${path}`, init), env, { waitUntil: () => {} });

const count = (html, pattern) => (html.match(pattern) ?? []).length;

describe('the home page', () => {
  test('has one title, one h1, a canonical, and complete share tags', async () => {
    const response = await get('/');
    expect(response.status).toBe(200);
    expect(response.headers.get('x-robots-tag')).toBeNull();
    expect(response.headers.get('etag')).toBeNull();
    const html = await response.text();

    expect(count(html, /<title>/g)).toBe(1);
    expect(html).toContain(`<title>${HOME_TITLE}</title>`);
    expect(count(html, /<h1[ >]/g)).toBe(1);
    expect(html).toContain(`<link rel="canonical" href="${HOME_URL}">`);
    expect(html).not.toContain('noindex');
    expect(HOME_DESCRIPTION.length).toBeLessThanOrEqual(160);
    for (const tag of [
      'name="description"',
      'property="og:type"',
      'property="og:site_name"',
      'property="og:url"',
      'property="og:title"',
      'property="og:description"',
      'property="og:image"',
      'name="twitter:card"',
      'name="twitter:title"',
      'name="twitter:description"',
      'name="twitter:image"',
    ]) {
      expect(count(html, new RegExp(`<meta ${tag} `, 'g'))).toBe(1);
    }
  });

  test('hides the prerender with a head style so the app never flashes', async () => {
    const html = await (await get('/')).text();
    // The hide style is in <head> before <body>.
    const bodyStart = html.indexOf('<body');
    const head = html.slice(0, bodyStart);
    expect(head).toContain('id="seo-prerender-hide"');
    expect(head).toContain('#static-page{display:none!important}');
    // The noscript override keeps the prerender visible without JS.
    expect(html).toContain(
      '<noscript><style>#static-page{display:flex!important}</style></noscript>',
    );
    // The style tag appears before <body>.
    expect(html.indexOf('seo-prerender-hide')).toBeLessThan(bodyStart);
  });

  test('is readable without the app', async () => {
    const html = await (await get('/')).text();
    const main = /<main id="static-page">([\s\S]*?)<\/main>/.exec(html)?.[1] ?? '';
    const words = main
      .replace(/<style>[\s\S]*?<\/style>/, '')
      .replace(/<[^>]+>/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
    expect(words.length).toBeGreaterThanOrEqual(150);
    expect(html).toContain('<div id="root"><main');
  });

  test('links Mention and Oxy with plain, followable anchors', async () => {
    const html = await (await get('/')).text();
    const anchors = html.match(/<a\b[^>]*>[^<]*<\/a>/g) ?? [];
    for (const [href, label] of [
      ['https://mention.org/', 'Mention'],
      ['https://oxy.so/', 'Built by Oxy'],
    ]) {
      expect(anchors).toContain(`<a href="${href}">${label}</a>`);
      expect(count(html, new RegExp(`<a [^>]*href="${href.replaceAll('/', '\\/')}"`, 'g'))).toBe(1);
    }
    expect(html).not.toMatch(/<a\b[^>]*rel="[^"]*(nofollow|sponsored|ugc)/);
  });

  test('describes the organization, the site and the app', async () => {
    const html = await (await get('/')).text();
    const json = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)?.[1];
    expect(JSON.parse(json)['@graph'].map((node) => node['@type'])).toEqual([
      'Organization',
      'WebSite',
      'SoftwareApplication',
    ]);
  });
});

describe('screens of the app', () => {
  test.each(ROUTES.filter((route) => route !== '/').map((route) => route.replace(':id', 'x')))(
    '%s is the shell, noindex',
    async (path) => {
      const response = await get(path);
      expect(response.status).toBe(200);
      expect(response.headers.get('x-robots-tag')).toBe('noindex, nofollow');
      const html = await response.text();
      expect(html).toContain('<div id="root"></div>');
      expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
      expect(html).not.toContain('rel="canonical"');
    },
  );

  test('a trailing slash is the same screen', async () => {
    expect((await get('/saved/')).status).toBe(200);
  });

  test('HEAD answers without a body', async () => {
    const response = await get('/place/x', { method: 'HEAD' });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('');
  });

  /** A route file without a line in `routes.js` would be a 404 in production. */
  test('routes.js lists exactly the screens in app/', () => {
    const app = join(FRONTEND, 'app');
    const routes = readdirSync(app, { recursive: true })
      .map((file) => relative(app, join(app, file)))
      .filter((file) => /\.[jt]sx?$/.test(file) && !/(^|\/)(_layout|\+html)\./.test(file))
      .map((file) => {
        // Groups, catch-alls and `+` routes need `routes.js` to learn them first.
        expect(file).not.toMatch(/[(+]|\[\.\.\./);
        const path = file
          .replace(/\.[jt]sx?$/, '')
          .replace(/(^|\/)index$/, '')
          .replace(/\[[^\]]+\]/g, ':id');
        return `/${path}`;
      });
    expect(routes.sort()).toEqual([...ROUTES].sort());
  });
});

describe('addresses nothing answers', () => {
  test.each(['/nope', '/place', '/place/a/b', '/savedx', '/_sitemap'])(
    '%s is a 404 page, not the app',
    async (path) => {
      const response = await get(path);
      expect(response.status).toBe(404);
      expect(response.headers.get('content-type')).toStartWith('text/html');
      expect(response.headers.get('x-robots-tag')).toBe('noindex, nofollow');
      const html = await response.text();
      expect(html).toContain('Page not found');
      expect(html).not.toContain('id="root"');
    },
  );

  test.each(['/sitemap_index.xml', '/llms-full.txt', '/_expo/static/js/web/entry-old.js'])(
    '%s is a plain 404',
    async (path) => {
      const response = await get(path);
      expect(response.status).toBe(404);
      expect(response.headers.get('content-type')).toStartWith('text/plain');
    },
  );
});

test('/map/ is the map origin', async () => {
  const response = await get('/map/tiles/99/0/0.pbf');
  expect(response.status).toBe(404);
  expect(response.headers.get('access-control-allow-origin')).toBe('*');
});

describe('crawler files', () => {
  test('are files', async () => {
    for (const path of ['/robots.txt', '/sitemap.xml', '/llms.txt']) {
      expect((await get(path)).status).toBe(200);
    }
  });

  test('the sitemap lists the home page, dated as its words are', () => {
    const sitemap = read('public/sitemap.xml');
    expect([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1])).toEqual([
      HOME_URL,
    ]);
    expect(sitemap).toContain(`<lastmod>${HOME_UPDATED}</lastmod>`);
  });

  test('robots keeps training crawlers and signed-in screens out', () => {
    const robots = read('public/robots.txt');
    expect(robots).toContain('Sitemap: https://goway.to/sitemap.xml');
    expect(robots.match(/^User-agent: \*$/gm)).toHaveLength(1);
    expect(robots).toContain(
      'User-agent: *\nContent-Signal: search=yes,ai-train=no,use=reference\nAllow: /\n',
    );
    for (const path of ['/contribute', '/lists', '/saved']) {
      expect(robots).toContain(`Disallow: ${path}\n`);
    }
    for (const agent of [
      'GPTBot',
      'ClaudeBot',
      'CCBot',
      'Applebot-Extended',
      'Bytespider',
      'meta-externalagent',
    ]) {
      expect(robots).toContain(`User-agent: ${agent}\nDisallow: /\n`);
    }
  });

  test('robots lets Google-Extended in', () => {
    const robots = read('public/robots.txt');
    expect(robots.match(/^User-agent: Google-Extended$/gm)).toHaveLength(1);
    expect(robots).toContain('User-agent: Google-Extended\nAllow: /\n');
  });

  test('wrangler.toml answers a miss with 404 and runs the Worker for /', () => {
    const wrangler = read('wrangler.toml');
    expect(wrangler).toMatch(/^main = "worker\/index\.js"$/m);
    expect(wrangler).toMatch(/^not_found_handling = "none"$/m);
    expect(wrangler).toMatch(/run_worker_first = \[\s*"\/",/);
  });
});
