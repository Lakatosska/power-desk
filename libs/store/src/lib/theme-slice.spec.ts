import { describe, expect, it } from 'vitest';
import { setThemeMode, themeSlice } from './theme-slice';

describe('themeSlice', () => {
  it('starts in light mode', () => {
    expect(themeSlice.getInitialState()).toEqual({ mode: 'light' });
  });

  it('switches to dark mode', () => {
    const state = themeSlice.reducer({ mode: 'light' }, setThemeMode('dark'));

    expect(state).toEqual({ mode: 'dark' });
  });

  it('does not mutate the previous state', () => {
    const previous = { mode: 'light' as const };

    const next = themeSlice.reducer(previous, setThemeMode('dark'));

    expect(previous.mode).toBe('light');
    expect(next).not.toBe(previous);
  });
});
