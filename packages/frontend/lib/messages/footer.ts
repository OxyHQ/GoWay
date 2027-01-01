/**
 * The footer's ecosystem links, and their words per locale.
 *
 * One list feeds both places a person or a crawler can meet them: the app's own
 * footer (`features/explore/SiteFooter.tsx`, hydrated) and the words the Worker
 * writes into the home page before any script runs (`worker/document.js`). They
 * are plain anchors, followed by search engines: never `nofollow`, never
 * `sponsored`. `__tests__/footer.test.ts` keeps the two in step.
 *
 * A name is not translated ("Mention"); the sentence around Oxy is.
 * `__tests__/footer.test.ts` asserts every locale carries every key.
 */
export const SITE_LINKS = [
  { id: 'mention', href: 'https://mention.org/', labelKey: 'footer.mention' },
  { id: 'oxy', href: 'https://oxy.so/', labelKey: 'footer.builtByOxy' },
] as const;

export const FOOTER_EN: Record<string, string> = {
  'footer.label': 'About GoWay',
  'footer.mention': 'Mention',
  'footer.builtByOxy': 'Built by Oxy',
};

export const FOOTER_ES: Record<string, string> = {
  'footer.label': 'Acerca de GoWay',
  'footer.mention': 'Mention',
  'footer.builtByOxy': 'Creado por Oxy',
};
