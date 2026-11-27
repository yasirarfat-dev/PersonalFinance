import type { ReactNode } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';

import { makeStyles } from '../theme';
import { Icon, type IconName } from './icon';
import { Text } from './text';

export interface ListRowProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly icon?: IconName;
  /** End slot: an <Amount>, a <Badge>, a toggle. A chevron is shown automatically when the row is pressable. */
  readonly trailing?: ReactNode;
  readonly onPress?: () => void;
  readonly accessibilityHint?: string;
}

const useStyles = makeStyles((t) => ({
  root: {
    minHeight: t.size.fab + t.space.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
    paddingVertical: t.space.sm,
    paddingHorizontal: t.space.md,
  },
  pressed: { backgroundColor: t.colors.surfaceMuted },
  stacked: { flexWrap: 'wrap' },
  tile: {
    width: 40,
    height: 40,
    borderRadius: t.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.primarySoft,
  },
  texts: { flex: 1, gap: t.space.xxs },
  trailing: { flexDirection: 'row', alignItems: 'center', gap: t.space.xxs, maxWidth: '40%' },
  stackedTrailing: { width: '100%', maxWidth: '100%' },
}));

export function ListRow({ title, subtitle, icon, trailing, onPress, accessibilityHint }: ListRowProps) {
  const styles = useStyles();
  const { fontScale } = useWindowDimensions();
  const stackTrailing = trailing !== undefined && fontScale >= 1.5;
  const rowStyle = [styles.root, stackTrailing && styles.stacked];
  const body = (
    <>
      {icon !== undefined && (
        <View style={styles.tile}>
          <Icon name={icon} size={20} color="primary" />
        </View>
      )}
      <View style={styles.texts}>
        <Text variant="bodyStrong">{title}</Text>
        {subtitle !== undefined && (
          <Text variant="label" tone="muted">
            {subtitle}
          </Text>
        )}
      </View>
      {(trailing !== undefined || onPress !== undefined) && (
        <View style={[styles.trailing, stackTrailing && styles.stackedTrailing]}>
          {trailing}
          {onPress !== undefined && <Icon name="chevronForward" size={18} color="textMuted" />}
        </View>
      )}
    </>
  );
  if (onPress === undefined) {
    return (
      <View style={rowStyle} accessible>
        {body}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [...rowStyle, pressed && styles.pressed]}
    >
      {body}
    </Pressable>
  );
}

const useGroupStyles = makeStyles((t) => ({
  root: {
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.lg,
    overflow: 'hidden',
  },
  divider: {
    height: t.size.hairline,
    backgroundColor: t.colors.border,
    marginStart: t.space.md + 40 + t.space.sm,
    marginEnd: t.space.md,
  },
}));

/** A rounded group of rows with inset hairline dividers (settings lists, account lists). */
export function ListGroup({ children }: { readonly children: readonly ReactNode[] }) {
  const styles = useGroupStyles();
  return (
    <View style={styles.root}>
      {children.map((child, index) => (
        <View key={index}>
          {index > 0 && <View style={styles.divider} />}
          {child}
        </View>
      ))}
    </View>
  );
}
