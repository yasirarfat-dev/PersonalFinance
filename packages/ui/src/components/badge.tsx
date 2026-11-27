import { View } from 'react-native';

import { makeStyles, useTheme } from '../theme';
import type { ColorTokens } from '../tokens';
import { Text } from './text';

export type BadgeTone = 'neutral' | 'primary' | 'positive' | 'warning' | 'danger' | 'info';

const TONE: Record<BadgeTone, { bg: keyof ColorTokens; fg: keyof ColorTokens }> = {
  neutral: { bg: 'surfaceMuted', fg: 'textMuted' },
  primary: { bg: 'primarySoft', fg: 'onPrimarySoft' },
  positive: { bg: 'positiveSoft', fg: 'positive' },
  warning: { bg: 'warningSoft', fg: 'warning' },
  danger: { bg: 'negativeSoft', fg: 'negativeStrong' },
  info: { bg: 'infoSoft', fg: 'info' },
};

const useStyles = makeStyles((t) => ({
  root: { borderRadius: t.radius.full, paddingHorizontal: t.space.xs, paddingVertical: 2, alignSelf: 'center' },
}));

/** Text always carries the meaning; tone only reinforces it (never colour alone, G-A11Y-05). */
export function Badge({ label, tone = 'neutral' }: { readonly label: string; readonly tone?: BadgeTone }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.root, { backgroundColor: colors[TONE[tone].bg] }]}>
      <Text variant="caption" style={{ color: colors[TONE[tone].fg], fontWeight: '600' }}>
        {label}
      </Text>
    </View>
  );
}
