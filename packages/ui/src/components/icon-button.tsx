import { Pressable } from 'react-native';

import { makeStyles } from '../theme';
import type { ColorTokens } from '../tokens';
import { Icon, type IconName } from './icon';

export interface IconButtonProps {
  readonly icon: IconName;
  /** Required: an icon alone has no accessible name. Already translated. */
  readonly label: string;
  readonly onPress: () => void;
  readonly color?: keyof ColorTokens;
  readonly accessibilityHint?: string;
}

const useStyles = makeStyles((t) => ({
  root: {
    width: t.size.minTarget,
    height: t.size.minTarget,
    borderRadius: t.radius.full,
    backgroundColor: t.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  pressed: { opacity: 0.7 },
}));

export function IconButton({ icon, label, onPress, color = 'text', accessibilityHint }: IconButtonProps) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [styles.root, pressed && styles.pressed]}
    >
      <Icon name={icon} color={color} />
    </Pressable>
  );
}
