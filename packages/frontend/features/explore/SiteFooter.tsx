/**
 * The ecosystem links at the foot of the browse panel: Mention and Oxy.
 *
 * Real anchors (`<a href>` on web), so a crawler follows them after hydration
 * exactly as it follows the ones the Worker writes into the home page's
 * prerendered words (`worker/document.js`). `rel` carries `noopener` only:
 * nothing here is `nofollow`.
 */
import { View } from 'react-native';
import { Link } from 'expo-router';

import { useTranslation } from '@/lib/i18n';
import { SITE_LINKS } from '@/lib/messages/footer';

export function SiteFooter({ testID }: { testID?: string }) {
  const { t } = useTranslation();
  return (
    <View
      accessibilityRole="navigation"
      accessibilityLabel={t('footer.label')}
      className="flex-row flex-wrap items-center gap-x-space-16 gap-y-space-4 px-space-16 py-space-16"
      testID={testID ?? 'site-footer'}
    >
      {SITE_LINKS.map((link) => (
        <Link
          key={link.id}
          href={link.href}
          target="_blank"
          rel="noopener"
          className="text-caption text-muted-foreground underline"
          testID={`site-footer-${link.id}`}
        >
          {t(link.labelKey)}
        </Link>
      ))}
    </View>
  );
}
