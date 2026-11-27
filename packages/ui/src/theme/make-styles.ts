import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import { useTheme } from './theme-provider';
import type { Theme } from './theme';

type NamedStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

/**
 * Themed, cached StyleSheets: `const useStyles = makeStyles((t) => ({ root: { padding: t.space.md } }))`.
 * The factory runs once per theme object, never per render (design-system.md § Low-end rendering budget).
 * The `S & NamedStyles` return type mirrors StyleSheet.create so style literals keep their exact types.
 */
export function makeStyles<S extends NamedStyles>(factory: (theme: Theme) => S & NamedStyles): () => Readonly<S> {
  const cache = new WeakMap<Theme, Readonly<S>>();
  return function useStyles(): Readonly<S> {
    const theme = useTheme();
    let styles = cache.get(theme);
    if (styles === undefined) {
      styles = StyleSheet.create(factory(theme));
      cache.set(theme, styles);
    }
    return styles;
  };
}
