import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';

import { Badge, Button, Card, Icon, Screen, ScreenHeader, StatusDot, Text, makeStyles } from '@pf/ui';

import { AnswerCard } from '../components/answer-card';

const useStyles = makeStyles((t) => ({
  heroIcon: {
    width: t.size.minTarget,
    height: t.size.minTarget,
    borderRadius: t.radius.md,
    backgroundColor: t.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCopy: { gap: t.space.xxs },
  heroAction: { marginTop: t.space.xs },
  answers: { gap: t.space.xs },
  backupHead: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: t.space.xs },
  backupTitle: { flex: 1, flexBasis: '50%' },
}));

/**
 * Home answers the five questions at a glance (product.md). The R1 subset arrives with F-RPT-03:
 * what I have (F-ACC-01, F-FX-01), where it went (F-RPT-04), what I owe, and backup status (F-BAK-04).
 */
export function HomeScreen() {
  const { t } = useTranslation(['home', 'common']);
  const router = useRouter();
  const styles = useStyles();

  return (
    <Screen
      header={
        <ScreenHeader
          title={t('home:header.title')}
          trailing={<StatusDot tone="unknown" label={t('home:backup.dotNotSetUp')} />}
        />
      }
    >
      <Card tone="surfaceRaised">
        <View style={styles.heroIcon}>
          <Icon name="record" color="primary" />
        </View>
        <View style={styles.heroCopy}>
          <Text variant="headline" accessibilityRole="header">
            {t('home:firstEntry.title')}
          </Text>
          <Text tone="muted">{t('home:firstEntry.body')}</Text>
        </View>
        <View style={styles.heroAction}>
          <Button
            label={t('home:firstEntry.action')}
            icon="add"
            size="lg"
            fullWidth
            onPress={() => router.push('/capture')}
          />
        </View>
      </Card>

      <View style={styles.answers}>
        <AnswerCard icon="accounts" title={t('home:have.title')} emptyText={t('home:have.empty')} />
        <AnswerCard icon="reports" title={t('home:spent.title')} emptyText={t('home:spent.empty')} />
        <AnswerCard icon="owe" title={t('home:owe.title')} emptyText={t('home:owe.empty')} />
      </View>

      <Card>
        <View style={styles.backupHead}>
          <Icon name="backup" color="primary" />
          <Text style={styles.backupTitle} variant="bodyStrong" accessibilityRole="header">
            {t('home:backup.title')}
          </Text>
          <Badge label={t('common:action.comingSoon')} />
        </View>
        <Text variant="body" tone="muted">
          {t('home:backup.body')}
        </Text>
      </Card>
    </Screen>
  );
}
