import { describe, expect, it } from 'vitest';
import type { MarketArea, PriceTick } from '@power-desk/contracts';
import { appendHistory, toPricesByArea } from './history';
import { MAX_HISTORY_POINTS, type HistoryByArea } from './price-store';

const tick = (area: MarketArea, timestamp: number, price = 80): PriceTick => ({
  area,
  price,
  timestamp,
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
