import { useSelector } from '@tanstack/react-store';
import type { MarketArea } from '@power-desk/contracts';
import { priceStore } from './price-store';

export const useConnectionStatus = () =>
  useSelector(priceStore, (state) => state.status);

export const usePrices = () => useSelector(priceStore, (state) => state.prices);

export const useAreaPrice = (area: MarketArea) =>
  useSelector(priceStore, (state) => state.prices[area]);

export const useTrades = () => useSelector(priceStore, (state) => state.trades);
