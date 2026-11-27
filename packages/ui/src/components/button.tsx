import { Pressable, View } from 'react-native';

import { makeStyles, useTheme } from '../theme';
import type { ColorTokens } from '../tokens';
import { Icon, type IconName } from './icon';
import { Text } from './text';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive';

const VARIANT: Record<ButtonVariant, { bg: keyof ColorTokens | null; fg: keyof ColorTokens }> = {
  primary: { bg: 'primaryFill', fg: 'onPrimary' },
  secondary: { bg: 'primarySoft', fg: 'onPrimarySoft' },
  tertiary: { bg: null, fg: 'primary' },
  destructive: { bg: 'negativeStrong', fg: 'onNegativeStrong' },
};

export interface ButtonProps {
  /** Already translated. */
  readonly label: string;
  readonly onPress: () => void;
  readonly variant?: ButtonVariant;
  readonly size?: 'md' | 'lg';
  readonly icon?: IconName;
  readonly disabled?: boolean;
  readonly fullWidth?: boolean;
  readonly accessibilityHint?: string;
}

const useStyles = makeStyles((t) => ({
  base: {
    minHeight: t.size.minTarget,
    paddingHorizontal: t.space.lg,
    paddingVertical: t.space.xs,
    borderRadius: t.radius.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: t.space.xs,
    overflow: 'hidden',
  },
  lg: { minHeight: t.size.fab },
  fullWidth: { alignSelf: 'stretch' },
  hug: { alignSelf: 'flex-start' },
  disabled: { backgroundColor: t.colors.surfaceMuted },
  pressed: { opacity: 0.78 },
  content: { flexDirection: 'row', alignItems: 'center', gap: t.space.xs },
  label: { flexShrink: 1 },
}));

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  disabled = false,
  fullWidth = false,
  accessibilityHint,
}: ButtonProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const v = VARIANT[variant];
  const fg = disabled ? 'textMuted' : v.fg;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        size === 'lg' && styles.lg,
        fullWidth ? styles.fullWidth : styles.hug,
        v.bg !== null && { backgroundColor: colors[v.bg] },
        disabled && v.bg !== null && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.content}>
        {icon !== undefined && <Icon name={icon} size={20} color={fg} />}
        <Text variant="bodyStrong" align="center" style={[styles.label, { color: colors[fg] }]}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}
