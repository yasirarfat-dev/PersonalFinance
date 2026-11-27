import { createContext, useContext, type ReactNode } from 'react';

import { themes, type SchemeName, type Theme } from './theme';

const ThemeContext = createContext<Theme | null>(null);

export interface ThemeProviderProps {
  /** Resolved by the app from the system setting and the user's override (settings, F-PLAT-10.AC3). */
  readonly scheme: SchemeName;
  readonly children: ReactNode;
}

export function ThemeProvider({ scheme, children }: ThemeProviderProps) {
  return <ThemeContext.Provider value={themes[scheme]}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (theme === null) throw new Error('useTheme() must be used inside <ThemeProvider>.');
  return theme;
}
