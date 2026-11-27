import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { EmptyState, Screen } from '@pf/ui';

interface State {
  readonly error: Error | null;
}

/**
 * Last line of defence (architecture.md § Error handling). Never shows raw error text, which could contain user data.
 * F-PLAT-08 adds: write the error code to the redacted diagnostics log, plus "Copy diagnostics" and "Export data" actions.
 */
export class AppErrorBoundary extends Component<{ readonly children: ReactNode }, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Intentionally empty until the diagnostics log exists (F-PLAT-08). No telemetry, ever (D-019).
  }

  override render(): ReactNode {
    if (this.state.error === null) return this.props.children;
    return <ErrorFallback onRetry={() => this.setState({ error: null })} />;
  }
}

function ErrorFallback({ onRetry }: { readonly onRetry: () => void }) {
  const { t } = useTranslation(['errors', 'common']);
  return (
    <Screen edges={['top', 'bottom']}>
      <EmptyState
        icon="privacy"
        title={t('errors:boundary.title')}
        body={t('errors:boundary.body')}
        action={{ label: t('common:action.tryAgain'), onPress: onRetry }}
      />
    </Screen>
  );
}
