import { Fragment } from 'react';
import { Pressable, View } from 'react-native';

import { makeStyles } from '../theme';
import { Icon, type IconName } from './icon';
import { Text } from './text';

export interface TabBarItem {
  readonly key: string;
  readonly label: string;
  readonly icon: IconName;
  readonly selected: boolean;
  readonly onPress: () => void;
  readonly accessibilityHint?: string;
}

export interface TabBarProps {
  readonly items: readonly TabBarItem[];
  /** The raised central "+" (product.md § Navigation, D-031). Inserted before the item at `insertAt`. */
  readonly primaryAction: {
    readonly label: string;
    readonly accessibilityHint: string;
    readonly onPress: () => void;
    readonly insertAt: number;
  };
  readonly bottomInset: number;
}

const useStyles = makeStyles((t) => ({
  root: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: t.colors.surface,
    borderTopWidth: t.size.hairline,
    borderTopColor: t.colors.border,
    paddingTop: t.space.xxs,
    paddingHorizontal: t.space.xxs,
  },
  tab: {
    flex: 1,
    minHeight: t.size.tabBar,
    alignItems: 'center',
    paddingVertical: t.space.xxs,
    gap: t.space.xxs,
  },
  glyph: {
    minWidth: t.size.minTarget,
    minHeight: t.space.xl,
    borderRadius: t.radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { backgroundColor: t.colors.primarySoft },
  label: { fontWeight: '600' },
  selectedLabel: { fontWeight: '700' },
  primarySlot: { flex: 1, alignItems: 'center' },
  primary: {
    width: t.size.fab,
    height: t.size.fab,
    marginTop: -t.space.sm,
    borderRadius: t.size.fab / 2,
    backgroundColor: t.colors.accent,
    borderWidth: 4,
    borderColor: t.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  pressed: { opacity: 0.7 },
}));

/** The selected tab pairs a filled glyph background with a heavier label. The central action stays raised. */
export function TabBar({ items, primaryAction, bottomInset }: TabBarProps) {
  const styles = useStyles();
  return (
    <View style={[styles.root, { paddingBottom: bottomInset }]} accessibilityRole="tablist">
      {items.map((item, index) => (
        <Fragment key={item.key}>
          {index === primaryAction.insertAt && (
            <View style={styles.primarySlot}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={primaryAction.label}
                accessibilityHint={primaryAction.accessibilityHint}
                onPress={primaryAction.onPress}
                style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
              >
                <Icon name="add" color="onAccent" size={28} strokeWidth={2.75} />
              </Pressable>
            </View>
          )}
          <Pressable
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityHint={item.accessibilityHint}
            accessibilityState={{ selected: item.selected }}
            onPress={item.onPress}
            style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
          >
            <View style={[styles.glyph, item.selected && styles.selected]}>
              <Icon
                name={item.icon}
                size={22}
                color={item.selected ? 'text' : 'textMuted'}
                strokeWidth={item.selected ? 2.35 : 1.8}
              />
            </View>
            <Text
              variant="caption"
              align="center"
              maxFontSizeMultiplier={1.5}
              style={item.selected ? styles.selectedLabel : styles.label}
              tone={item.selected ? 'default' : 'muted'}
            >
              {item.label}
            </Text>
          </Pressable>
        </Fragment>
      ))}
    </View>
  );
}
