/**
 * GoWay's Bloom package (`packages/bloom`, the map Bloom apps draw) says what this package says: the same published styles in the
 * same lights at the same addresses, the same credit and its words, the same timer and the same mark. It is Bloom, not TypeScript,
 * so it cannot import these; this test reads its sources and holds each value to the one here, so the two never drift.
 */
import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LABEL_LANGUAGES } from '@goway.to/sdk';
import { DEFAULT_GOWAY_WEB_BASE_URL } from '@goway.to/sdk/map';

import { MAP_STYLE_CATALOGUE, mapStylePath } from '../../contracts/src/map-style-names';
import { CREDIT_AUTO_COLLAPSE_MS } from '../src/compactCredit';
import { CREDIT_LABELS } from '../src/creditLabels';

const BLOOM = join(import.meta.dir, '..', '..', 'bloom');
const MODULE = join(BLOOM, 'components', 'GoWayMap');
const read = (path: string) => readFileSync(path, 'utf8');

/** A Bloom catalog's language for each label language: a regional label reads its language's catalog. */
const CATALOG: Record<string, string> = { 'pt-BR': 'pt', 'zh-Hans': 'zh' };

describe('the Bloom package’s styles', () => {
  const style = read(join(MODULE, 'Style.bloom'));
  const offered = MAP_STYLE_CATALOGUE.filter((entry) => entry.offer !== 'development');

  test('are the styles GoWay offers, in the picker’s order', () => {
    const block = style.slice(style.indexOf('public enum GoWayMapStyle'));
    const cases = [...block.slice(0, block.indexOf('}')).matchAll(/case (\w+)/g)].map((m) => m[1]);
    expect(cases).toEqual(offered.map((entry) => entry.id));
  });

  test('each in the lights it is published in, its default first', () => {
    const lights = new Map<string, string[]>();
    for (const m of style.matchAll(/case ((?:\.\w+, )*\.\w+):\s*return \[([^\]]*)\]/g)) {
      const presets = m[2].split(',').map((p) => p.trim().replace(/^\./, ''));
      for (const id of m[1].split(',')) lights.set(id.trim().replace(/^\./, ''), presets);
    }
    for (const entry of offered) expect(lights.get(entry.id), entry.id).toEqual([...entry.presets]);
  });

  test('at the documents GoWay serves', () => {
    expect(style).toContain(`public let GOWAY_ORIGIN = "${DEFAULT_GOWAY_WEB_BASE_URL}"`);
    expect(mapStylePath({ style: 'standard', preset: 'night' })).toBe(
      '/map/styles/standard/night.json',
    );
    expect(style).toContain(
      '"\\(GOWAY_ORIGIN)/map/styles/\\(self.rawValue)/\\(self.light(for: scheme).rawValue).json"',
    );
  });
});

describe('the Bloom package’s credit', () => {
  const credit = read(join(MODULE, 'Credit.bloom'));

  test('folds after the same time', () => {
    expect(credit).toContain(`public let CREDIT_AUTO_COLLAPSE_MS = ${CREDIT_AUTO_COLLAPSE_MS}`);
  });

  test('names the same sources, linked to the same pages', () => {
    const attribution = read(join(import.meta.dir, '..', 'src', 'MapAttribution.tsx'));
    const pairs = (text: string, re: RegExp) => [...text.matchAll(re)].map((m) => [m[1], m[2]]);
    const ours = pairs(attribution, /\{ label: '([^']+)', href: '([^']+)' \}/g);
    expect(ours.length).toBeGreaterThan(0);
    expect(pairs(credit, /MapCreditLink\(label: "([^"]+)", href: "([^"]+)"\)/g)).toEqual(ours);
  });

  test('says show and hide in every label language, in the same words', () => {
    const files = readdirSync(join(BLOOM, 'locales')).sort();
    expect(files).toEqual(LABEL_LANGUAGES.map((l) => `${CATALOG[l] ?? l}.json`).sort());
    for (const language of LABEL_LANGUAGES) {
      const catalog = JSON.parse(
        read(join(BLOOM, 'locales', `${CATALOG[language] ?? language}.json`)),
      );
      expect(catalog.gowayMap.credit.show, language).toBe(CREDIT_LABELS.show[language]);
      expect(catalog.gowayMap.credit.hide, language).toBe(CREDIT_LABELS.hide[language]);
    }
  });
});

test('the Bloom package’s mark is as wide as this package’s', () => {
  const brand = read(join(import.meta.dir, '..', 'src', 'MapBrand.tsx'));
  const width = brand.match(/export const MAP_BRAND_WIDTH = (\d+);/)?.[1];
  expect(width).toBeDefined();
  expect(read(join(MODULE, 'GoWayMap.bloom'))).toContain(`public let MAP_BRAND_WIDTH = ${width}.0`);
});
