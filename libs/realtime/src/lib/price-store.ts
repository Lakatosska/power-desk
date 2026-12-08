import { Store } from '@tanstack/react-store';
import type { MarketArea, PriceTick } from '@power-desk/contracts';

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';
export type PricesByArea = Partial<Record<MarketArea, PriceTick>>;

export type PriceState = {
  status: ConnectionStatus;
  prices: PricesByArea;
};

export const priceStore = new Store<PriceState>({
  status: 'connecting',
  prices: {},
});
