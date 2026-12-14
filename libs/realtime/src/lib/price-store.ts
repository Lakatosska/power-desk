import { Store } from '@tanstack/react-store';
import type { MarketArea, PriceTick, Trade } from '@power-desk/contracts';

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';
export type PricesByArea = Partial<Record<MarketArea, PriceTick>>;

export type PricePoint = {
  time: number; // ms since epoch
  value: number; // €/MWh
};
export type HistoryByArea = Partial<Record<MarketArea, PricePoint[]>>;

export const MAX_HISTORY_POINTS = 240; // 2 минуты при тике 500 мс
export const MAX_TRADES = 10_000;

export type PriceState = {
  status: ConnectionStatus;
  prices: PricesByArea;
  history: HistoryByArea;
  trades: Trade[]; // newest first
};

export const priceStore = new Store<PriceState>({
  status: 'connecting',
  prices: {},
  history: {},
  trades: [],
});
