import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import ThemeToggle from '../src/components/ui/ThemeToggle.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';

const renderToggle = () =>
  render(
    <ThemeProvider>
      <ThemeToggle />
    </ThemeProvider>
  );

describe('theme toggle', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('starts on System when nothing is saved', () => {
    renderToggle();
    expect(screen.getByRole('radio', { name: 'System theme' })).toBeChecked();
  });

  it('switches to dark, marks the page and remembers the choice', async () => {
    renderToggle();
    await userEvent.click(screen.getByRole('radio', { name: 'Dark theme' }));
    expect(document.documentElement).toHaveClass('dark');
    expect(localStorage.getItem('resultiq-theme')).toBe('dark');
    expect(screen.getByRole('radio', { name: 'Dark theme' })).toBeChecked();
  });

  it('switches back to light and removes the dark mark', async () => {
    renderToggle();
    await userEvent.click(screen.getByRole('radio', { name: 'Dark theme' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Light theme' }));
    expect(document.documentElement).not.toHaveClass('dark');
    expect(localStorage.getItem('resultiq-theme')).toBe('light');
  });

  it('uses the saved choice on the next visit', () => {
    localStorage.setItem('resultiq-theme', 'dark');
    renderToggle();
    expect(document.documentElement).toHaveClass('dark');
    expect(screen.getByRole('radio', { name: 'Dark theme' })).toBeChecked();
  });

  it('ignores a saved value it does not know', () => {
    localStorage.setItem('resultiq-theme', 'purple');
    renderToggle();
    expect(screen.getByRole('radio', { name: 'System theme' })).toBeChecked();
  });
});
