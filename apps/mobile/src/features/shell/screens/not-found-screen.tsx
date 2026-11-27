import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';

import { EmptyState, Screen } from '@pf/ui';

export function NotFoundScreen() {
  const { t } = useTranslation('errors');
  const router = useRouter();
  return (
    <Screen edges={['top', 'bottom']}>
      <EmptyState
        icon="info"
        title={t('notFound.title')}
        body={t('notFound.body')}
        action={{ label: t('notFound.action'), onPress: () => router.replace('/') }}
      />
    </Screen>
  );
}
