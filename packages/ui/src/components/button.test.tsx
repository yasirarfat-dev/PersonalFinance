import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ThemeProvider } from '../theme';
import { Button } from './button';
import { EmptyState } from './empty-state';

describe('Button', () => {
  it('is an accessible, pressable button with its label as name', async () => {
    const onPress = jest.fn();
    await render(
      <ThemeProvider scheme="light">
        <Button label="Save" onPress={onPress} />
      </ThemeProvider>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('exposes the disabled state and ignores presses', async () => {
    const onPress = jest.fn();
    await render(
      <ThemeProvider scheme="dark">
        <Button label="Save" onPress={onPress} disabled />
      </ThemeProvider>,
    );
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('EmptyState', () => {
  it('names its heading and offers exactly one action', async () => {
    await render(
      <ThemeProvider scheme="light">
        <EmptyState
          icon="activity"
          title="Nothing yet"
          body="Add something."
          action={{ label: 'Add', onPress: () => {} }}
        />
      </ThemeProvider>,
    );
    expect(screen.getByRole('header', { name: 'Nothing yet' })).toBeOnTheScreen();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });
});
