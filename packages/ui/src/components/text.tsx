import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { makeStyles, useTheme } from '../theme';
import type { ColorTokens, TypeVariant } from '../tokens';

export type TextTone =
  'default' | 'muted' | 'primary' | 'positive' | 'warning' | 'danger' | 'info' | 'onPrimary' | 'onPrimarySoft';

const TONE_ROLE: Record<TextTone, keyof ColorTokens> = {
  default: 'text',
  muted: 'textMuted',
  primary: 'primary',
  positive: 'positive',
  warning: 'warning',
  danger: 'negativeStrong',
  info: 'info',
  onPrimary: 'onPrimary',
  onPrimarySoft: 'onPrimarySoft',
};

// RN swaps 'left'/'right' under RTL (I18nManager.doLeftAndRightSwapInRTL), so these behave as logical start/end.
const ALIGN: Record<'start' | 'center' | 'end', TextStyle['textAlign']> = {
  start: 'left',
  center: 'center',
  end: 'right',
};

export interface TextProps extends Omit<RNTextProps, 'style'> {
  readonly variant?: TypeVariant;
  readonly tone?: TextTone;
  readonly align?: keyof typeof ALIGN;
  /** Tabular figures so digits line up in columns. Always on for amounts (design-system.md § Type scale). */
  readonly tabular?: boolean;
  readonly style?: RNTextProps['style'];
}

const useStyles = makeStyles((t) => ({
  tabular: { fontVariant: ['tabular-nums'] },
  ...t.type,
}));

/** The only text primitive. Font scaling stays on; never fix heights on text containers (G-A11Y-02). */
export function Text({
  variant = 'body',
  tone = 'default',
  align = 'start',
  tabular = false,
  style,
  ...rest
}: TextProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <RNText
      {...rest}
      style={[
        styles[variant],
        { color: colors[TONE_ROLE[tone]], textAlign: ALIGN[align] },
        tabular && styles.tabular,
        style,
      ]}
    />
  );
}
