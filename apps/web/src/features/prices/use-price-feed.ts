import { useEffect, useState } from 'react';
import type { MarketArea, PriceTick } from '@power-desk/contracts';

const WS_URL = 'ws://localhost:8080';

type PricesByArea = Partial<Record<MarketArea, PriceTick>>;

export const usePriceFeed = (): PricesByArea => {
  const [prices, setPrices] = useState<PricesByArea>({});

  useEffect(() => {
    const ws = new WebSocket(WS_URL);

    let buffer: PricesByArea = {};
    let frameId: number | null = null;

    const flush = () => {
      frameId = null;
      const updates = buffer;
      buffer = {};
      setPrices((prev) => ({ ...prev, ...updates }));
    };

    ws.onmessage = (event) => {
      const tick = JSON.parse(event.data) as PriceTick;
      buffer[tick.area] = tick;
      if (frameId === null) {
        frameId = requestAnimationFrame(flush);
      }
    };

    return () => {
      ws.close();
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }
    };
  }, []);

  return prices;
};
