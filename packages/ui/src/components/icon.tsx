import { I18nManager } from 'react-native';
import {
  ArrowDownUp,
  CalendarClock,
  CalendarRange,
  Gauge,
  PiggyBank,
  ChartPie,
  ChevronRight,
  CreditCard,
  FileText,
  FolderLock,
  HandCoins,
  House,
  Info,
  Languages,
  LayoutGrid,
  Lock,
  NotebookPen,
  Palette,
  Plus,
  ReceiptText,
  ScrollText,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  SwatchBook,
  Tags,
  Wallet,
  X,
} from 'lucide-react-native';

import { useTheme } from '../theme';
import type { ColorTokens } from '../tokens';

/**
 * The icon registry: one vector set, imported per icon so it tree-shakes (design-system.md § Low-end rendering budget).
 * Add icons here by semantic name, never import lucide directly in features.
 */
const ICONS = {
  add: Plus,
  activity: ReceiptText,
  accounts: Wallet,
  backup: FolderLock,
  card: CreditCard,
  chevronForward: ChevronRight,
  close: X,
  categories: Tags,
  designSystem: SwatchBook,
  diagnostics: Stethoscope,
  document: FileText,
  home: House,
  importExport: ArrowDownUp,
  info: Info,
  language: Languages,
  lock: Lock,
  more: LayoutGrid,
  owe: HandCoins,
  plan: CalendarRange,
  bills: CalendarClock,
  goals: PiggyBank,
  safeToSpend: Gauge,
  palette: Palette,
  privacy: ShieldCheck,
  record: NotebookPen,
  reports: ChartPie,
  search: Search,
  sparkles: Sparkles,
  statement: ScrollText,
} as const;

export type IconName = keyof typeof ICONS;

/** Directional icons flip in RTL (design-system.md § RTL). */
const MIRRORED_IN_RTL: ReadonlySet<IconName> = new Set<IconName>(['chevronForward']);

export interface IconProps {
  readonly name: IconName;
  readonly size?: number;
  readonly color?: keyof ColorTokens;
  readonly strokeWidth?: number;
}

/** Decorative by default: the meaning is carried by the labelled control around it. */
export function Icon({ name, size, color = 'text', strokeWidth = 2 }: IconProps) {
  const theme = useTheme();
  const Glyph = ICONS[name];
  const mirrored = MIRRORED_IN_RTL.has(name) && I18nManager.isRTL;
  return (
    <Glyph
      size={size ?? theme.size.icon}
      color={theme.colors[color]}
      strokeWidth={strokeWidth}
      style={mirrored ? { transform: [{ scaleX: -1 }] } : undefined}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
