import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Card, Icon, Text, makeStyles, type IconName } from '@pf/ui';

export interface AnswerCardProps {
  readonly icon: IconName;
  readonly title: string;
  /** The answer itself, e.g. an <Amount>. Until data exists, `emptyText` explains what will appear. */
  readonly value?: ReactNode;
  readonly emptyText: string;
  readonly onPress?: () => void;
}

const useStyles = makeStyles((t) => ({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: t.space.sm },
  copy: { flex: 1, gap: t.space.xxs },
  tile: {
    width: 40,
    height: 40,
    borderRadius: t.radius.md,
    backgroundColor: t.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));

/** One of Home's five questions (product.md § Navigation). Every number on it will open Explain (F-RPT-02). */
export function AnswerCard({ icon, title, value, emptyText, onPress }: AnswerCardProps) {
  const styles = useStyles();
  return (
    <Card {...(onPress !== undefined && { onPress, accessibilityLabel: title })}>
      <View style={styles.row}>
        <View style={styles.tile}>
          <Icon name={icon} size={20} color="primary" />
        </View>
        <View style={styles.copy}>
          <Text variant="bodyStrong" accessibilityRole="header">
            {title}
          </Text>
          {value ?? (
            <Text variant="label" tone="muted">
              {emptyText}
            </Text>
          )}
        </View>
      </View>
    </Card>
  );
}
