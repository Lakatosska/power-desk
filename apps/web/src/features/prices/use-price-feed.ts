import { useEffect, useState } from 'react';
import type {
  MarketArea,
  PriceTick,
  ServerMessage,
} from '@power-desk/contracts';

const WS_URL = 'ws://localhost:8080';

type PricesByArea = Partial<Record<MarketArea, PriceTick>>;

const toPricesByArea = (ticks: PriceTick[]): PricesByArea => {
  const result: PricesByArea = {};
  for (const tick of ticks) {
    result[tick.area] = tick;
  }
  return result;
};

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
      const message = JSON.parse(event.data) as ServerMessage;

      switch (message.type) {
        case 'snapshot':
          buffer = {};
          setPrices(toPricesByArea(message.ticks));
          break;

        case 'update':
          for (const tick of message.ticks) {
            buffer[tick.area] = tick;
          }
          if (frameId === null) {
            frameId = requestAnimationFrame(flush);
          }
          break;

        default: {
          const unknownMessage: never = message;
          console.warn('Unknown message from server', unknownMessage);
        }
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
