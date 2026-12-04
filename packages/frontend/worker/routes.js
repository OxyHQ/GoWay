/**
 * Every address `app/` has a screen for. The web export is one `index.html`, so
 * this list is how the Worker tells a deep link (the shell, 200) from an address
 * nothing answers (404). `:id` is one path segment.
 *
 * `__tests__/web.test.js` walks `app/` and fails when the two disagree: a new
 * route file without a line here would be a 404 on goway.to.
 */
export const ROUTES = [
  '/',
  '/attribution',
  '/camera/:id',
  '/contribute',
  '/frame',
  '/lists',
  '/lists/:id',
  '/place/:id',
  '/saved',
  '/saved/:id',
  '/street3d/:id',
  '/studio',
];

const MATCHERS = ROUTES.map(
  (route) => new RegExp(`^${route.replaceAll(':id', '[^/]+').replace(/\/$/, '')}/?$`),
);

export const isAppRoute = (pathname) => MATCHERS.some((matcher) => matcher.test(pathname));
