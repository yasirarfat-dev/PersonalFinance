import type { ReactNode } from 'react';
import { View } from 'react-native';

import { makeStyles } from '../theme';
import { Text } from './text';

export interface ScreenHeaderProps {
  readonly title: string;
  readonly eyebrow?: string;
  readonly compact?: boolean;
  /** Right-hand (end) slot: book switcher, backup dot, close button. */
  readonly trailing?: ReactNode;
}

const useStyles = makeStyles((t) => ({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: t.space.lg,
    paddingBottom: t.space.xs,
    gap: t.space.sm,
  },
  compact: { paddingTop: t.space.md, paddingBottom: 0 },
  titles: { flex: 1, gap: t.space.xxs },
}));

export function ScreenHeader({ title, eyebrow, compact = false, trailing }: ScreenHeaderProps) {
  const styles = useStyles();
  return (
    <View style={[styles.root, compact && styles.compact]}>
      <View style={styles.titles}>
        {eyebrow !== undefined && (
          <Text variant="label" tone="muted">
            {eyebrow}
          </Text>
        )}
        <Text variant={compact ? 'headline' : 'display'} accessibilityRole="header">
          {title}
        </Text>
      </View>
      {trailing}
    </View>
  );
}
