import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { priceStore } from '@power-desk/realtime';
import { PricesTable } from './prices-table';

window.matchMedia ??= (query: string) =>
  ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  } as MediaQueryList);

const initialState = priceStore.state;

beforeEach(() => {
  priceStore.setState(() => initialState);
});

afterEach(() => {
  cleanup();
});

describe('PricesTable', () => {
  it('shows a row per area with formatted prices', () => {
    priceStore.setState((state) => ({
      ...state,
      status: 'connected',
      prices: {
        DE: { area: 'DE', price: 81.5, timestamp: 0 },
        FR: { area: 'FR', price: -3.256, timestamp: 0 },
      },
    }));

    render(<PricesTable />);

    expect(screen.getByText('DE')).toBeTruthy();
    expect(screen.getByText('81.50')).toBeTruthy();
    expect(screen.getByText('FR')).toBeTruthy();
    expect(screen.getByText('-3.26')).toBeTruthy();
    expect(screen.getByText('Live')).toBeTruthy();
  });

  it('shows the disconnected status', () => {
    priceStore.setState((state) => ({ ...state, status: 'disconnected' }));

    render(<PricesTable />);

    expect(screen.getByText('Disconnected, reconnecting…')).toBeTruthy();
  });

  it('updates when the store changes', () => {
    priceStore.setState((state) => ({
      ...state,
      prices: { DE: { area: 'DE', price: 80, timestamp: 0 } },
    }));
    render(<PricesTable />);

    act(() => {
      priceStore.setState((state) => ({
        ...state,
        prices: { DE: { area: 'DE', price: 90, timestamp: 1000 } },
      }));
    });

    expect(screen.getByText('90.00')).toBeTruthy();
    expect(screen.queryByText('80.00')).toBeNull();
  });
});
