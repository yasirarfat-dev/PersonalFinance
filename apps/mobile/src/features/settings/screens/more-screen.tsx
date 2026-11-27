import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';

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

import type { ParseKeys } from 'i18next';

interface Destination {
  readonly key: ParseKeys<'settings'>;
  readonly icon: IconName;
}

interface Section {
  readonly title: ParseKeys<'settings'>;
  readonly rows: readonly Destination[];
}

/** Everything else (product.md § Navigation). Each row becomes a route as its feature lands; until then it says so. */
const SECTIONS: readonly Section[] = [
  {
    title: 'section.money',
    rows: [
      { key: 'row.accounts', icon: 'accounts' },
      { key: 'row.reports', icon: 'reports' },
    ],
  },
  {
    title: 'section.data',
    rows: [
      { key: 'row.backup', icon: 'backup' },
      { key: 'row.importExport', icon: 'importExport' },
    ],
  },
  {
    title: 'section.privacy',
    rows: [
      { key: 'row.appLock', icon: 'lock' },
      { key: 'row.privacy', icon: 'privacy' },
    ],
  },
  {
    title: 'section.preferences',
    rows: [
      { key: 'row.language', icon: 'language' },
      { key: 'row.appearance', icon: 'palette' },
    ],
  },
  {
    title: 'section.about',
    rows: [
      { key: 'row.diagnostics', icon: 'diagnostics' },
      { key: 'row.about', icon: 'info' },
    ],
  },
];

const useStyles = makeStyles((t) => ({
  promise: { flexDirection: 'row', alignItems: 'center', gap: t.space.sm },
  promiseText: { flex: 1 },
}));

export function MoreScreen() {
  const { t } = useTranslation(['settings', 'common']);
  const router = useRouter();
  const styles = useStyles();
  const soon = <Badge label={t('common:action.comingSoon')} />;

  return (
    <Screen header={<ScreenHeader title={t('settings:header.title')} />}>
      <Card tone="surfaceRaised">
        <View style={styles.promise}>
          <Icon name="privacy" color="primary" />
          <Text variant="label" style={styles.promiseText}>
            {t('common:app.privacyPromise')}
          </Text>
        </View>
      </Card>

      {SECTIONS.map((section) => (
        <View key={section.title}>
          <SectionHeader title={t(`settings:${section.title}`)} />
          <ListGroup>
            {section.rows.map((row) => (
              <ListRow key={row.key} icon={row.icon} title={t(`settings:${row.key}`)} trailing={soon} />
            ))}
          </ListGroup>
        </View>
      ))}

      {__DEV__ && (
        <View>
          <SectionHeader title={t('settings:section.developer')} />
          <ListGroup>
            {[
              <ListRow
                key="design-system"
                icon="designSystem"
                title={t('settings:row.designSystem')}
                onPress={() => router.push('/dev/design-system')}
              />,
            ]}
          </ListGroup>
        </View>
      )}
    </Screen>
  );
}
