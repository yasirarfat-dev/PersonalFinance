import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithProviders } from '../../testing/render-with-providers';
import { ShellTabBar } from './components/shell-tab-bar';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

const ROUTES = ['index', 'activity', 'plan', 'more'].map((name) => ({ key: `${name}-key`, name, params: undefined }));
const TITLES: Record<string, string> = { index: 'Home', activity: 'Activity', plan: 'Plan', more: 'More' };

describe('ShellTabBar (D-031)', () => {
  it('shows five slots in order: Home, Activity, +, Plan, More', async () => {
    const descriptors = Object.fromEntries(ROUTES.map((r) => [r.key, { options: { title: TITLES[r.name] } }]));
    const emitter = { emit: jest.fn(() => ({ defaultPrevented: false })) };
    const navigateToTab = jest.fn();
    const props = {
      state: { index: 0, routes: ROUTES },
      descriptors,
      emitter,
      navigateToTab,
      insets: { top: 0, bottom: 0, left: 0, right: 0 },
    };
    // The props mirror BottomTabBarProps closely enough for the component; the cast keeps the test free of router internals.
    await renderWithProviders(<ShellTabBar {...(props as unknown as Parameters<typeof ShellTabBar>[0])} />);

    const tabs = screen.getAllByRole('tab').map((tab) => tab.props['accessibilityLabel'] as string);
    expect(tabs).toEqual(['Home', 'Activity', 'Plan', 'More']);
    expect(screen.getByRole('tab', { name: 'Home' })).toBeSelected();

    await fireEvent.press(screen.getByRole('tab', { name: 'Plan' }));
    expect(navigateToTab).toHaveBeenCalledWith('plan-key');

    await fireEvent.press(screen.getByRole('button', { name: 'Add' }));
    expect(mockPush).toHaveBeenCalledWith('/capture');
  });
});
