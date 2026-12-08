import { useStore } from '@tanstack/react-store';
import type { MarketArea } from '@power-desk/contracts';
import { priceStore } from './price-store';

export const useConnectionStatus = () =>
  useStore(priceStore, (state) => state.status);

export const usePrices = () => useStore(priceStore, (state) => state.prices);

export const useAreaPrice = (area: MarketArea) =>
  useStore(priceStore, (state) => state.prices[area]);
