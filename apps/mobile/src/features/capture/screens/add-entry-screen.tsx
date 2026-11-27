import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';

import { Card, EmptyState, IconButton, Screen, ScreenHeader } from '@pf/ui';

/**
 * Capture in seconds (product.md J1): amount keypad → type → category → account → date → note → Save, with drafts that survive
 * locks, calls and crashes. Owner features: F-CAP-01, F-CAP-02, F-CAP-12; AmountKeypad comes from @pf/ui (F-PLAT-07.AC4).
 */
export function AddEntryScreen() {
  const { t } = useTranslation(['capture', 'common']);
  const router = useRouter();
  return (
    <Screen
      edges={['bottom']}
      header={
        <ScreenHeader
          title={t('capture:add.title')}
          compact
          trailing={<IconButton icon="close" label={t('common:action.close')} onPress={() => router.back()} />}
        />
      }
    >
      <Card>
        <EmptyState icon="record" title={t('capture:add.placeholderTitle')} body={t('capture:add.placeholderBody')} />
      </Card>
    </Screen>
  );
}
