// Tailwind v4 + NativeWind entry. Importing it here is what makes react-native-css
// compile the utility stylesheet for the web build, so className layout utilities
// (from this app and @oxy.so/services) render on web instead of falling through to
// react-native-web's base View reset. Pairs with postcss.config.mjs.
import '../global.css';

import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { OxyProvider, useAccountColor } from '@oxy.so/services/ui/client';
import { BloomProvider } from '@oxy.so/bloom/provider';
import { PortalOutlet, PortalProvider } from '@oxy.so/bloom/portal';
import { ConnectionStatusToasts } from '@oxy.so/bloom/connection-status';

import { OXY_CLIENT_ID } from '@/lib/config';
import { oxyServices } from '@/lib/oxyServices';
import { queryClient } from '@/lib/queryClient';
import { THEME_PERSIST_KEY, themeStorage } from '@/lib/themePersistence';
import { LocaleProvider } from '@/lib/i18n';
import { ErrorFallback } from '@/components/error-fallback';
import { installSchedulerYield } from '@/lib/platform/schedulerYield';

// `scheduler.yield()` where the platform lacks it (Safari, Hermes), before
// anything that yields: three's material warm-up (`lib/platform/schedulerYield.ts`).
void installSchedulerYield();

/**
 * Top-level error boundary. expo-router renders this whenever a render error
 * escapes a nested route, so an unexpected crash falls back to a branded retry
 * screen instead of a blank white screen.
 */
export function ErrorBoundary(props: { error: Error; retry: () => void }) {
  return <ErrorFallback {...props} />;
}

/**
 * GoWay's root.
 *
 * **There is no auth route group, and that is the product decision.** The
 * scaffolder ships an `AuthRouter` that redirects the whole `(app)` group to
 * `(auth)` until a session resolves; GoWay deletes it, because the map is
 * public (AGENTS.md → Privacy; issues #2 and #7: "browse without signing in",
 * "Do not require location permission to open GoWay"). A route-group swap is
 * the wrong shape for a product whose ENTRY is public and whose private parts
 * are individual ACTIONS — saving a place, editing one, building a list,
 * contributing. Those are gated one at a time by `useAuthGate()`
 * (`lib/authGate.ts`), which opens the in-app Oxy account dialog at the moment
 * the user asks for the thing, rather than in front of the thing they did not.
 *
 * `OxyProvider` remains the single session authority on both platforms, and
 * sign-in remains the in-app `OxyAccountDialog` — never a redirect to an IdP.
 *
 * Provider order, and why:
 *
 *  - `BloomProvider` is ABOVE everything that renders, including any future
 *    splash or loading branch. `useTheme()` throws outside it, and a splash
 *    rendered as a sibling would be a cold-start-only crash that `tsc` and
 *    Jest both pass straight over.
 *  - `PortalProvider`/`PortalOutlet` is mounted here, exactly once. The other
 *    two Bloom outlets are NOT mounted here on purpose: `OxyProvider` already
 *    renders `SurfaceProvider` (which renders `SurfaceHost`) and `ToastOutlet`
 *    internally, and a second mount of either silently duplicates every
 *    surface and every toast.
 */
/** The account's colour, worn once: below both `OxyProvider` and `BloomProvider`. */
function AccountColor() {
  useAccountColor();
  return null;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        {/* No KeyboardProvider here: OxyProvider mounts the one. A second one above it
            took the native keyboard events, so every keyboard hook under OxyProvider read
            a closed keyboard. */}
        <BloomProvider
          colorPreset="blue"
          persistKey={THEME_PERSIST_KEY}
          storage={themeStorage}
          imageResolver={(id, variant) => oxyServices.assets.publicUrl(id, variant ?? 'thumb')}
        >
          <QueryClientProvider client={queryClient}>
            <OxyProvider oxyServices={oxyServices} clientId={OXY_CLIENT_ID}>
              {/* Renders nothing itself — it pushes to the toast store that
                  OxyProvider's own <ToastOutlet /> renders. */}
              <ConnectionStatusToasts />
              <AccountColor />
              <LocaleProvider>
                <PortalProvider>
                  <Stack screenOptions={{ headerShown: false }}>
                    {/* 2D → 3D: the scene's poster scales in over a fade,
                        rather than a sideways push away from the map. */}
                    <Stack.Screen name="street3d/[sceneId]" options={{ animation: 'fade' }} />
                  </Stack>
                  <StatusBar style="auto" />
                  <PortalOutlet />
                </PortalProvider>
              </LocaleProvider>
            </OxyProvider>
          </QueryClientProvider>
        </BloomProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
