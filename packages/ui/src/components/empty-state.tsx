import { View } from 'react-native';

import { makeStyles } from '../theme';
import { Button } from './button';
import { Icon, type IconName } from './icon';
import { Text } from './text';

export interface EmptyStateProps {
  readonly icon: IconName;
  readonly title: string;
  readonly body: string;
  /** One clear next action (product.md § Progressive disclosure). */
  readonly action?: { readonly label: string; readonly onPress: () => void };
}

const useStyles = makeStyles((t) => ({
  root: { alignItems: 'center', paddingVertical: t.space.lg, gap: t.space.xs },
  halo: {
    width: 72,
    height: 72,
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: t.space.xs,
  },
  action: { marginTop: t.space.md, alignSelf: 'stretch' },
}));

export function EmptyState({ icon, title, body, action }: EmptyStateProps) {
  const styles = useStyles();
  return (
    <View style={styles.root}>
      <View style={styles.halo}>
        <Icon name={icon} size={32} color="primary" />
      </View>
      <Text variant="title" align="center" accessibilityRole="header">
        {title}
      </Text>
      <Text variant="body" tone="muted" align="center">
        {body}
      </Text>
      {action !== undefined && (
        <View style={styles.action}>
          <Button label={action.label} onPress={action.onPress} icon="add" fullWidth />
        </View>
      )}
    </View>
  );
}
