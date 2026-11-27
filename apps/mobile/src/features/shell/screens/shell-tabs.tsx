import { useTranslation } from 'react-i18next';
import { Tabs } from 'expo-router/js-tabs';

import { ShellTabBar } from '../components/shell-tab-bar';

/** Five slots, final from R1 so muscle memory never changes (product.md § Navigation, D-031). */
export function ShellTabs() {
  const { t } = useTranslation('shell');
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <ShellTabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: t('tabs.home') }} />
      <Tabs.Screen name="activity" options={{ title: t('tabs.activity') }} />
      <Tabs.Screen name="plan" options={{ title: t('tabs.plan') }} />
      <Tabs.Screen name="more" options={{ title: t('tabs.more') }} />
    </Tabs>
  );
}
