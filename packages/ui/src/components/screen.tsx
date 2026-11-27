import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { makeStyles } from '../theme';

export interface ScreenProps {
  readonly children: ReactNode;
  readonly header?: ReactNode;
  /** Scroll the content (default). Lists use FlashList instead and pass `scroll={false}`. */
  readonly scroll?: boolean;
  /** Tab screens leave the bottom edge to the tab bar. Modals include it. */
  readonly edges?: readonly Edge[];
}

const useStyles = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.colors.bg },
  content: { flexGrow: 1, paddingHorizontal: t.space.gutter, paddingBottom: t.space.xl, gap: t.space.md },
  fill: { flex: 1, paddingHorizontal: t.space.gutter },
}));

/** Every screen's frame: background, safe areas, gutter and vertical rhythm. */
export function Screen({ children, header, scroll = true, edges = ['top'] }: ScreenProps) {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.root} edges={edges}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {header}
          {children}
        </ScrollView>
      ) : (
        <View style={styles.fill}>
          {header}
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}
