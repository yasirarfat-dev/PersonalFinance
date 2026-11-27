import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { ParseKeys } from 'i18next';

import {
  Badge,
  Card,
  Icon,
  ListGroup,
  ListRow,
  Screen,
  ScreenHeader,
  SectionHeader,
  Text,
  makeStyles,
  type IconName,
} from '@pf/ui';

interface Preview {
  readonly title: ParseKeys<'plan'>;
  readonly hint: ParseKeys<'plan'>;
  readonly icon: IconName;
}

/** What Plan answers once M2/M3 land (product.md § Navigation): F-REC-01, F-BUD-01, F-GOAL-01, F-FC-01. */
const PREVIEWS: readonly Preview[] = [
  { title: 'row.bills', hint: 'row.billsHint', icon: 'bills' },
  { title: 'row.budgets', hint: 'row.budgetsHint', icon: 'reports' },
  { title: 'row.goals', hint: 'row.goalsHint', icon: 'goals' },
  { title: 'row.safeToSpend', hint: 'row.safeToSpendHint', icon: 'safeToSpend' },
];

const useStyles = makeStyles((t) => ({
  introHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: t.space.sm },
}));

/**
 * The future: bills and income, budgets, goals, debts, safe-to-spend, runway, forecast. Present from R1 so the five-slot tab bar
 * never changes (D-031); until M2 it explains what is coming instead of showing empty numbers.
 */
export function PlanScreen() {
  const { t } = useTranslation(['plan', 'common']);
  const styles = useStyles();
  return (
    <Screen header={<ScreenHeader title={t('plan:header.title')} />}>
      <Card tone="surfaceRaised">
        <View style={styles.introHead}>
          <Icon name="plan" color="primary" />
          <Badge label={t('common:action.comingSoon')} />
        </View>
        <Text variant="title" accessibilityRole="header">
          {t('plan:intro.title')}
        </Text>
        <Text tone="muted">{t('plan:intro.body')}</Text>
      </Card>
      <View>
        <SectionHeader title={t('plan:section.upcoming')} />
        <ListGroup>
          {PREVIEWS.map((row) => (
            <ListRow key={row.title} icon={row.icon} title={t(`plan:${row.title}`)} subtitle={t(`plan:${row.hint}`)} />
          ))}
        </ListGroup>
      </View>
    </Screen>
  );
}
