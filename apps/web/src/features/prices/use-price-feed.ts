import { useEffect, useState } from 'react';
import type {
  MarketArea,
  PriceTick,
  ServerMessage,
} from '@power-desk/contracts';

const WS_URL = 'ws://localhost:8080';
const INITIAL_RETRY_MS = 1000;
const MAX_RETRY_MS = 10_000;

type PricesByArea = Partial<Record<MarketArea, PriceTick>>;

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

const toPricesByArea = (ticks: PriceTick[]): PricesByArea => {
  const result: PricesByArea = {};
  for (const tick of ticks) {
    result[tick.area] = tick;
  }
  return result;
};

export const usePriceFeed = (): {
  prices: PricesByArea;
  status: ConnectionStatus;
} => {
  const [prices, setPrices] = useState<PricesByArea>({});
  const [status, setStatus] = useState<ConnectionStatus>('connecting');

  useEffect(() => {
    let ws: WebSocket | null = null;
    let buffer: PricesByArea = {};
    let frameId: number | null = null;
    let retryTimeoutId: ReturnType<typeof setTimeout> | null = null;
    let retryDelay = INITIAL_RETRY_MS;
    let disposed = false;

    const flush = () => {
      frameId = null;
      const updates = buffer;
      buffer = {};
      setPrices((prev) => ({ ...prev, ...updates }));
    };

    const connect = () => {
      //console.log(new Date().toLocaleTimeString(), 'connecting… next retry delay:', retryDelay);
      retryTimeoutId = null;
      setStatus('connecting');
      ws = new WebSocket(WS_URL);

      ws.onopen = () => {
        retryDelay = INITIAL_RETRY_MS;
        setStatus('connected');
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

      ws.onclose = () => {
        if (disposed) {
          return;
        }
        setStatus('disconnected');
        const delayWithJitter = retryDelay * (0.5 + Math.random());
        retryTimeoutId = setTimeout(connect, delayWithJitter);
        retryDelay = Math.min(retryDelay * 2, MAX_RETRY_MS);
      };
    };

    const reconnectNow = () => {
      if (disposed || retryTimeoutId === null) {
        return;
      }
      clearTimeout(retryTimeoutId);
      retryDelay = INITIAL_RETRY_MS;
      connect();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        reconnectNow();
      }
    };

    connect();
    window.addEventListener('online', reconnectNow);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      disposed = true;
      window.removeEventListener('online', reconnectNow);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (retryTimeoutId !== null) {
        clearTimeout(retryTimeoutId);
      }
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }
      ws?.close();
    };
  }, []);

  return { prices, status };
};
