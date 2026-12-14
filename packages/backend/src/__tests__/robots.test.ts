/** `GET /robots.txt` on the API origin. `./testEnv` first: `src/config` parses at module load. */

import './testEnv';
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { createApp } from '../app';
import { ROBOTS_TXT } from '../routes/robots';

let server: Server;
let origin: string;

beforeAll(async () => {
  server = createApp().listen(0);
  await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  const { port } = server.address() as AddressInfo;
  origin = `http://127.0.0.1:${String(port)}`;
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe('robots.txt', () => {
  it('is served as plain text to a caller with no session', async () => {
    for (const method of ['GET', 'HEAD']) {
      const response = await fetch(`${origin}/robots.txt`, { method });
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toBe('text/plain; charset=utf-8');
      expect(await response.text()).toBe(method === 'GET' ? ROBOTS_TXT : '');
    }
  });

  it('is the web app policy without its screens and sitemap', () => {
    const web = readFileSync(join(__dirname, '../../../frontend/public/robots.txt'), 'utf8');
    expect(ROBOTS_TXT).toBe(
      web
        .replace(/# Signed-in screens.*?\n\n/s, '')
        .replace(/^Disallow: \/(contribute|lists|saved)\n/gm, '')
        .replace(/\nSitemap: .*\n/, ''),
    );
  });
});
