/**
 * What the map Worker is configured with, as code.
 *
 * These five are neither secrets nor different per deployment, so they are
 * constants here and not Worker variables: changing one is a commit, a review
 * and a deploy, and `wrangler.toml` carries no `[vars]` table. The R2 bucket
 * binding (`MAP_TILES`) stays in `wrangler.toml`, because a binding is
 * infrastructure and not a value.
 *
 * Two of them can still be overridden by a Worker binding of the same name:
 * the archive key and the city manifest key. That exists for the unit tests,
 * which serve fixture archives under their own keys, and for
 * `wrangler dev --var MAP_CITY_MANIFEST:...` against a local R2. Production
 * sets neither; a stale binding of that name left on the deployed Worker would
 * silently win over the constant, so never set one there.
 */

/**
 * The planet PMTiles archive the basemap is read from, an object key in the
 * `MAP_TILES` bucket.
 *
 * A VERSIONED key: a new planet build always gets a new one. A PMTiles archive
 * is addressed by byte offset, so overwriting the object a Worker is
 * mid-request against does not serve a stale tile — it serves whatever now
 * lives at that offset, which is a directory decoded as a tile or a tile from
 * somewhere else on Earth. Never overwrite the object this names.
 *
 * To publish a NEW planet: upload it under a new dated key, change this
 * constant to that key, deploy, then delete the old object. That sequence is
 * also the rollback (change it back, deploy, before deleting).
 *
 * Live: `planet/20260921.pmtiles`, 84.2 GB, zoom 0-14, built from the
 * 2026-09-13 planet with the pinned Planetiler and verified before upload
 * (16 layers matching `lib/map/style/schema.ts`, and 7002 of 7002 sampled
 * `poi` features carrying their OSM element id).
 */
export const MAP_TILE_ARCHIVE = 'planet/20260921.pmtiles';

/**
 * The FALLBACK basemap upstream: the TileJSON *document*, not a `{z}/{x}/{y}`
 * template. It names the current date-stamped planet build and old builds are
 * deleted, so resolving it at request time (cached for an hour) is what stops a
 * deployment serving 404s from the day the next planet lands.
 *
 * Reached only while the `MAP_TILES` R2 binding is absent. It stays for one
 * more cycle as the rollback; once the archive has been live long enough to
 * trust, delete this, the fallback in `index.js`, and `OPENFREEMAP_ENDPOINTS`
 * from `lib/map/provider.ts` in the same commit, because each of them exists
 * only for the others. Must equal the value recorded in `provider.ts`
 * (duplicated rather than imported: a Worker bundle and an Expo bundle share no
 * build step).
 */
export const MAP_TILE_UPSTREAM = 'https://tiles.openfreemap.org/planet';

/**
 * The glyph upstream, for the scripts GoWay's own Inter ranges do not cover.
 * Inter is Latin, Greek and Cyrillic, and a Tokyo label with no `name:latin`
 * still falls through to the upstream Noto ranges; removing this would remove
 * the label, not the dependency. Must equal `UPSTREAM_GLYPH_TEMPLATE` in
 * `scripts/build-map-glyphs.ts` (a test holds them together).
 */
export const MAP_GLYPH_UPSTREAM = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';

/**
 * The relief prototype's elevation tiles, proxied so that no viewer's browser
 * talks to Mapterhorn (whose endpoint logs callers' IPs and publishes no usage
 * policy). Must equal `MAPTERHORN_ENDPOINTS.tiles` in `lib/map/provider.ts`.
 * Setting up `MAP_TERRAIN_ARCHIVE` (Mapterhorn's `planet.pmtiles` uploaded into
 * `MAP_TILES`: z0-12, 356 GB, ~$5.3/month on R2) serves them from GoWay's own
 * bucket first; this is then asked only for a tile the archive does not hold.
 * See `docs/MAP_TERRAIN_GLOBE.md` -> "The DEM".
 */
export const MAP_TERRAIN_UPSTREAM = 'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp';

/**
 * The city tiles' MANIFEST: its object key in `MAP_TILES`. The manifest names
 * one dated archive per region (buildings and roads) and which tiles each owns
 * (`city.js`, `docs/MAP_CITY_PLANET.md`). It is written after the archives it
 * names are uploaded, by `.github/workflows/build-city-tiles.yml` (which
 * writes this very key), or by hand for the first regions.
 *
 * ON since 2026-10-12, on the owner's approval. Every manifest ever published
 * is also kept as `city/manifests/<stamp>.json`. Rollback: copy a previous one
 * over `city/manifest.json` (live within ~6 minutes, no deploy). Switching city
 * tiles off altogether is a code change to `city.js`'s `configured`.
 */
export const MAP_CITY_MANIFEST = 'city/manifest.json';

/** The planet archive key: the constant, or a test's / `wrangler dev --var`'s override. */
export function tileArchiveKey(env) {
  return env.MAP_TILE_ARCHIVE ?? MAP_TILE_ARCHIVE;
}

/** The city manifest key: the constant, or a test's / `wrangler dev --var`'s override. */
export function cityManifestKey(env) {
  return env.MAP_CITY_MANIFEST ?? MAP_CITY_MANIFEST;
}
