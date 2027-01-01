import { describe, expect, test } from 'bun:test';

import { FOOTER_EN, FOOTER_ES, SITE_LINKS } from '../footer';

describe('Footer messages', () => {
  test('every locale carries exactly the same keys', () => {
    expect(Object.keys(FOOTER_ES).sort()).toEqual(Object.keys(FOOTER_EN).sort());
  });

  test('every link has a non-empty label in every locale', () => {
    for (const { labelKey } of SITE_LINKS) {
      expect(FOOTER_EN[labelKey]?.trim().length, `en ${labelKey}`).toBeGreaterThan(0);
      expect(FOOTER_ES[labelKey]?.trim().length, `es ${labelKey}`).toBeGreaterThan(0);
    }
  });

  test('the links are Mention and Oxy, as plain https origins', () => {
    expect(SITE_LINKS.map((link) => link.href)).toEqual([
      'https://mention.org/',
      'https://oxy.so/',
    ]);
    expect(FOOTER_EN['footer.builtByOxy']).toBe('Built by Oxy');
  });
});
