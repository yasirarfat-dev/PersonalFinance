import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithProviders } from '../../testing/render-with-providers';
import { HomeScreen } from './index';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

describe('HomeScreen (scaffold)', () => {
  it('shows the answer cards and opens capture from the first-entry card', async () => {
    await renderWithProviders(<HomeScreen />);

    expect(screen.getByRole('header', { name: 'Home' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'What you have' })).toBeOnTheScreen();
    expect(screen.getByRole('image', { name: 'Backup status: not set up yet' })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Record an expense' }));
    expect(mockPush).toHaveBeenCalledWith('/capture');
  });

  it('renders in the dark theme', async () => {
    await renderWithProviders(<HomeScreen />, { scheme: 'dark' });
    expect(screen.getByRole('header', { name: 'Where it went this month' })).toBeOnTheScreen();
  });
});
