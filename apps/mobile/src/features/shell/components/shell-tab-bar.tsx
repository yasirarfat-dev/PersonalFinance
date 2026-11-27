import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';

import { TabBar, type IconName, type TabBarItem } from '@pf/ui';

/** Route name → icon. Adding a tab means one entry here and one <Tabs.Screen>. */
const TAB_ICONS: Readonly<Record<string, IconName>> = {
  index: 'home',
  activity: 'activity',
  plan: 'plan',
  more: 'more',
};

/** The "+" sits before this many tabs: Home · Activity · (+) · Plan · More (product.md § Navigation, D-031). */
const PRIMARY_ACTION_INDEX = 2;

/** Adapts router state to the presentational @pf/ui TabBar. */
export function ShellTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { t } = useTranslation('shell');
  const router = useRouter();

  const items: TabBarItem[] = state.routes.map((route, index) => {
    const label = descriptors[route.key]?.options.title ?? route.name;
    const selected = state.index === index;
    return {
      key: route.key,
      label,
      icon: TAB_ICONS[route.name] ?? 'more',
      selected,
      accessibilityHint: t('a11y.tabHint', { name: label }),
      onPress: () => {
        // Mirrors expo-router's BottomTabBar so listeners (e.g. scroll-to-top) keep working.
        const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
        if (!selected && !event.defaultPrevented) navigateToTab(route.key);
      },
    };
  });

  return (
    <TabBar
      items={items}
      bottomInset={insets.bottom}
      primaryAction={{
        label: t('tabs.add'),
        accessibilityHint: t('a11y.addHint'),
        insertAt: PRIMARY_ACTION_INDEX,
        onPress: () => router.push('/capture'),
      }}
    />
  );
}
