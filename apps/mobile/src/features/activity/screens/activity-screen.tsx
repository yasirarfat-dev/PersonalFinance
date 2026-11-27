import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';

import { Card, EmptyState, Screen, ScreenHeader } from '@pf/ui';

/**
 * All transactions, day-grouped, with search and filters (F-RPT-01). The list will be a FlashList with keyset pagination
 * (`date, id` cursor, never OFFSET) fed by `useLedgerQuery(listActivity, …)` (architecture.md § Performance design).
 */
export function ActivityScreen() {
  const { t } = useTranslation('activity');
  const router = useRouter();
  return (
    <Screen header={<ScreenHeader title={t('header.title')} />}>
      <Card>
        <EmptyState
          icon="activity"
          title={t('empty.title')}
          body={t('empty.body')}
          action={{ label: t('empty.action'), onPress: () => router.push('/capture') }}
        />
      </Card>
    </Screen>
  );
}
