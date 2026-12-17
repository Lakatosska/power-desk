import type { MarketArea, PriceTick, Trade } from '@power-desk/contracts';
import { createFeedProcessor, setConnectionStatus } from './feed-processor';

const AREAS: MarketArea[] = ['DE', 'FR', 'NL', 'AT'];
const TICK_MS = 500;
const INITIAL_PRICE = 80;
const MAX_TRADES_PER_TICK = 40;

export const startDemoFeed = (): (() => void) => {
  const processor = createFeedProcessor();
  const prices = new Map<MarketArea, number>(
    AREAS.map((area) => [area, INITIAL_PRICE])
  );
  let nextTradeId = 1;

  const nextPrice = (current: number): number => {
    const change = (Math.random() - 0.5) * 4;
    return Math.round((current + change) * 100) / 100;
  };

  const currentTicks = (timestamp: number): PriceTick[] =>
    Array.from(prices, ([area, price]) => ({ area, price, timestamp }));

  const randomTrades = (timestamp: number): Trade[] =>
    Array.from(
      { length: Math.floor(Math.random() * (MAX_TRADES_PER_TICK + 1)) },
      (): Trade => {
        const area = AREAS[Math.floor(Math.random() * AREAS.length)];
        const marketPrice = prices.get(area) ?? INITIAL_PRICE;
        return {
          id: `demo-${nextTradeId++}`,
          area,
          side: Math.random() < 0.5 ? 'buy' : 'sell',
          price: Math.round((marketPrice + (Math.random() - 0.5)) * 100) / 100,
          volume: Math.round(Math.random() * 500) / 10,
          timestamp,
        };
      }
    );

  setConnectionStatus('connected');
  processor.handleMessage({
    type: 'snapshot',
    ticks: currentTicks(Date.now()),
  });

  const intervalId = setInterval(() => {
    for (const [area, current] of prices) {
      prices.set(area, nextPrice(current));
    }

    const timestamp = Date.now();
    processor.handleMessage({ type: 'update', ticks: currentTicks(timestamp) });

    const trades = randomTrades(timestamp);
    if (trades.length > 0) {
      processor.handleMessage({ type: 'trades', trades });
    }
  }, TICK_MS);

  return () => {
    clearInterval(intervalId);
    processor.dispose();
  };
};
