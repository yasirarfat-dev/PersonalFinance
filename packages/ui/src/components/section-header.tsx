import { View } from 'react-native';

import { makeStyles } from '../theme';
import { Text } from './text';

const useStyles = makeStyles((t) => ({
  root: { paddingTop: t.space.xs, paddingBottom: t.space.xs, paddingHorizontal: t.space.xxs },
}));

export function SectionHeader({ title }: { readonly title: string }) {
  const styles = useStyles();
  return (
    <View style={styles.root}>
      <Text variant="bodyStrong" tone="muted" accessibilityRole="header">
        {title}
      </Text>
    </View>
  );
}
