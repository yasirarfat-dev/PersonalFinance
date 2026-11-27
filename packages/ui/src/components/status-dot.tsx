import { View } from 'react-native';

import { makeStyles, useTheme } from '../theme';

export type StatusTone = 'ok' | 'attention' | 'failed' | 'unknown';

const useStyles = makeStyles((t) => ({
  hit: { minWidth: t.size.minTarget, minHeight: t.size.minTarget, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 10, height: 10, borderRadius: t.radius.full },
}));

/**
 * The small backup-status dot in the Home header (product.md § Navigation). The label is required and says the state
 * in words, because the colour alone means nothing to many people (G-A11Y-05).
 */
export function StatusDot({ tone, label }: { readonly tone: StatusTone; readonly label: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const fill = {
    ok: colors.positive,
    attention: colors.warning,
    failed: colors.negativeStrong,
    unknown: colors.borderStrong,
  }[tone];
  return (
    <View style={styles.hit} accessible accessibilityRole="image" accessibilityLabel={label}>
      <View style={[styles.dot, { backgroundColor: fill }]} />
    </View>
  );
}
