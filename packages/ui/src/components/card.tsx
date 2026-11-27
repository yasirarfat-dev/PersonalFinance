import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { makeStyles, useTheme } from '../theme';

export interface CardProps {
  readonly children: ReactNode;
  /** Makes the whole card one button. Give it a label that summarises the card (e.g. the answer it shows). */
  readonly onPress?: () => void;
  readonly accessibilityLabel?: string;
  readonly accessibilityHint?: string;
  readonly tone?: 'surface' | 'surfaceRaised' | 'primarySoft' | 'warningSoft';
}

const useStyles = makeStyles((t) => ({
  root: {
    borderRadius: t.radius.xl,
    padding: t.space.gutter,
    gap: t.space.sm,
    overflow: 'hidden',
  },
  pressed: { opacity: 0.78 },
}));

/** Elevation by surface tone (design-system.md § Radius and elevation). */
export function Card({ children, onPress, accessibilityLabel, accessibilityHint, tone = 'surface' }: CardProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const style = [styles.root, { backgroundColor: colors[tone] }];
  if (onPress === undefined) return <View style={style}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [...style, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}
