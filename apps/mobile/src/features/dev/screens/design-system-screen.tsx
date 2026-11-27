import { View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';

import {
  Badge,
  Button,
  Card,
  EmptyState,
  IconButton,
  ListGroup,
  ListRow,
  Screen,
  ScreenHeader,
  SectionHeader,
  StatusDot,
  Text,
  makeStyles,
  typeScale,
  useTheme,
  type ColorTokens,
  type TypeVariant,
} from '@pf/ui';

// Debug-only gallery of tokens and components (design-system.md § Component inventory: "a stories/sample screen").
// Strings here are developer-facing and deliberately not translated; this folder is exempt from the JSX-literal lint rule.

const noop = (): void => undefined;

const useStyles = makeStyles((t) => ({
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: t.space.xs },
  swatch: { width: 96, gap: t.space.xxs },
  chip: { height: 40, borderRadius: t.radius.md, borderWidth: t.size.hairline, borderColor: t.colors.border },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: t.space.xs, alignItems: 'center' },
}));

export function DesignSystemScreen() {
  const theme = useTheme();
  const styles = useStyles();
  const router = useRouter();
  if (!__DEV__) return <Redirect href="/" />;

  const roles = Object.keys(theme.colors) as (keyof ColorTokens)[]; // keys of the token object: safe by construction
  const variants = Object.keys(typeScale) as TypeVariant[]; // keys of the type scale: safe by construction

  return (
    <Screen
      edges={['top', 'bottom']}
      header={
        <ScreenHeader
          eyebrow={`Theme: ${theme.scheme}`}
          title="Design system"
          trailing={<IconButton icon="close" label="Close" onPress={() => router.back()} />}
        />
      }
    >
      <SectionHeader title="Colour roles" />
      <View style={styles.swatches}>
        {roles.map((role) => (
          <View key={role} style={styles.swatch}>
            <View style={[styles.chip, { backgroundColor: theme.colors[role] }]} />
            <Text variant="caption" tone="muted">
              {role}
            </Text>
          </View>
        ))}
      </View>

      <SectionHeader title="Type scale" />
      <Card>
        {variants.map((variant) => (
          <Text key={variant} variant={variant} tabular={variant === 'display'}>
            {variant === 'display' ? '৳1,25,000.50' : `${variant} · আমার টাকা · मेरा पैसा`}
          </Text>
        ))}
      </Card>

      <SectionHeader title="Buttons" />
      <Card>
        <Button label="Primary" onPress={noop} fullWidth />
        <Button label="Secondary" variant="secondary" onPress={noop} fullWidth />
        <Button label="Tertiary" variant="tertiary" onPress={noop} />
        <Button label="Delete" variant="destructive" onPress={noop} />
        <Button label="Disabled" onPress={noop} disabled />
      </Card>

      <SectionHeader title="Badges and status" />
      <View style={styles.row}>
        <Badge label="Neutral" />
        <Badge label="Primary" tone="primary" />
        <Badge label="Positive" tone="positive" />
        <Badge label="Warning" tone="warning" />
        <Badge label="Danger" tone="danger" />
        <Badge label="Info" tone="info" />
        <StatusDot tone="ok" label="Backup OK" />
        <StatusDot tone="attention" label="Backup needs attention" />
        <StatusDot tone="failed" label="Backup failed" />
      </View>

      <SectionHeader title="List rows" />
      <ListGroup>
        {[
          <ListRow key="a" icon="accounts" title="Cash" subtitle="Wallet · BDT" onPress={noop} />,
          <ListRow
            key="b"
            icon="card"
            title="Credit card"
            subtitle="You owe"
            trailing={<Badge label="Due 25 Nov" tone="warning" />}
          />,
        ]}
      </ListGroup>

      <SectionHeader title="Empty state" />
      <Card>
        <EmptyState
          icon="sparkles"
          title="Nothing here yet"
          body="One clear next action."
          action={{ label: 'Do it', onPress: noop }}
        />
      </Card>
    </Screen>
  );
}
