import { describe, expect, it } from 'vitest';
import type { MarketArea, PriceTick, Trade } from '@power-desk/contracts';
import { appendHistory, prependTrades, toPricesByArea } from './history';
import {
  MAX_HISTORY_POINTS,
  MAX_TRADES,
  type HistoryByArea,
} from './price-store';

const tick = (area: MarketArea, timestamp: number, price = 80): PriceTick => ({
  area,
  price,
  timestamp,
});

const trade = (id: string): Trade => ({
  id,
  area: 'DE',
  side: 'buy',
  price: 80,
  volume: 10,
  timestamp: 0,
});

describe('appendHistory', () => {
  it('adds ticks to empty history', () => {
    const result = appendHistory({}, [
      tick('DE', 1000, 80),
      tick('FR', 1000, 70),
    ]);

    expect(result).toEqual({
      DE: [{ time: 1000, value: 80 }],
      FR: [{ time: 1000, value: 70 }],
    });
  });

  it('keeps all ticks of the same area in order', () => {
    const result = appendHistory({}, [
      tick('DE', 1000),
      tick('DE', 1500),
      tick('DE', 2000),
    ]);

    expect(result.DE?.map((point) => point.time)).toEqual([1000, 1500, 2000]);
  });

  it('does not mutate the original history', () => {
    const history: HistoryByArea = { DE: [{ time: 1000, value: 80 }] };

    const result = appendHistory(history, [tick('DE', 1500)]);

    expect(history.DE).toHaveLength(1);
    expect(result.DE).not.toBe(history.DE);
  });

  it('keeps untouched areas by reference', () => {
    const frHistory = [{ time: 1000, value: 70 }];

    const result = appendHistory({ FR: frHistory }, [tick('DE', 1500)]);

    expect(result.FR).toBe(frHistory);
  });

  it(`keeps at most ${MAX_HISTORY_POINTS} points`, () => {
    const ticks = Array.from({ length: MAX_HISTORY_POINTS + 10 }, (_, i) =>
      tick('DE', i * 500)
    );

    const result = appendHistory({}, ticks);

    expect(result.DE).toHaveLength(MAX_HISTORY_POINTS);
    expect(result.DE?.[0].time).toBe(10 * 500);
  });
});

describe('toPricesByArea', () => {
  it('maps ticks to an object by area', () => {
    const de = tick('DE', 1000, 80);
    const fr = tick('FR', 1000, 70);

    const result = toPricesByArea([de, fr]);

    expect(result).toEqual({ DE: de, FR: fr });
  });

  it('keeps the last tick when an area appears twice', () => {
    const older = tick('DE', 1000, 80);
    const newer = tick('DE', 1500, 85);

    const result = toPricesByArea([older, newer]);

    expect(result.DE).toBe(newer);
  });
});

describe('prependTrades', () => {
  it('puts new trades first, newest on top', () => {
    const existing = [trade('1')];

    const result = prependTrades(existing, [trade('2'), trade('3')]);

    expect(result.map((t) => t.id)).toEqual(['3', '2', '1']);
  });

  it(`keeps at most ${MAX_TRADES} trades, dropping the oldest`, () => {
    const existing = Array.from({ length: MAX_TRADES }, (_, i) =>
      trade(`old-${i}`)
    );

    const result = prependTrades(existing, [trade('new')]);

    expect(result).toHaveLength(MAX_TRADES);
    expect(result[0].id).toBe('new');
    expect(result[result.length - 1].id).toBe(`old-${MAX_TRADES - 2}`);
  });

  it('does not mutate the incoming trades', () => {
    const incoming = [trade('2'), trade('3')];

    prependTrades([], incoming);

    expect(incoming.map((t) => t.id)).toEqual(['2', '3']);
  });
});
