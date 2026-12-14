import type { MarketArea, PriceTick, Trade } from '@power-desk/contracts';
import {
  MAX_HISTORY_POINTS,
  MAX_TRADES,
  type HistoryByArea,
  type PricePoint,
  type PricesByArea,
} from './price-store';

export const toPricesByArea = (ticks: PriceTick[]): PricesByArea => {
  const result: PricesByArea = {};
  for (const tick of ticks) {
    result[tick.area] = tick;
  }
  return result;
};

export const appendHistory = (
  history: HistoryByArea,
  ticks: PriceTick[]
): HistoryByArea => {
  const changed = new Map<MarketArea, PricePoint[]>();

  for (const tick of ticks) {
    let points = changed.get(tick.area);
    if (!points) {
      points = [...(history[tick.area] ?? [])];
      changed.set(tick.area, points);
    }
    points.push({ time: tick.timestamp, value: tick.price });
  }

  const next = { ...history };
  for (const [area, points] of changed) {
    next[area] = points.slice(-MAX_HISTORY_POINTS);
  }
  return next;
};

export const prependTrades = (trades: Trade[], newTrades: Trade[]): Trade[] =>
  [...newTrades].reverse().concat(trades).slice(0, MAX_TRADES);
