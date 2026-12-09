import type {
  MarketArea,
  PriceTick,
  ServerMessage,
} from '@power-desk/contracts';
import {
  MAX_HISTORY_POINTS,
  priceStore,
  type ConnectionStatus,
  type HistoryByArea,
  type PricePoint,
  type PricesByArea,
} from './price-store';

const INITIAL_RETRY_MS = 1000;
const MAX_RETRY_MS = 10_000;

const toPricesByArea = (ticks: PriceTick[]): PricesByArea => {
  const result: PricesByArea = {};
  for (const tick of ticks) {
    result[tick.area] = tick;
  }
  return result;
};

const appendHistory = (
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

const setStatus = (status: ConnectionStatus) => {
  priceStore.setState((state) => ({ ...state, status }));
};

export const startPriceFeed = (url: string): (() => void) => {
  let ws: WebSocket | null = null;
  let buffer: PricesByArea = {};
  let pendingHistory: PriceTick[] = [];
  let frameId: number | null = null;
  let retryTimeoutId: ReturnType<typeof setTimeout> | null = null;
  let retryDelay = INITIAL_RETRY_MS;
  let disposed = false;

  const flush = () => {
    frameId = null;
    const updates = buffer;
    buffer = {};
    pendingHistory = [];
    priceStore.setState((state) => ({
      ...state,
      prices: { ...state.prices, ...updates },
      history: appendHistory(state.history, pendingHistory),
    }));
  };

  const connect = () => {
    retryTimeoutId = null;
    setStatus('connecting');
    ws = new WebSocket(url);

    ws.onopen = () => {
      retryDelay = INITIAL_RETRY_MS;
      setStatus('connected');
    };

    ws.onmessage = (event) => {
      const message = JSON.parse(event.data) as ServerMessage;

      switch (message.type) {
        case 'snapshot': {
          const historyTicks = pendingHistory;
          buffer = {};
          pendingHistory = [];
          priceStore.setState((state) => ({
            ...state,
            prices: toPricesByArea(message.ticks),
            history: appendHistory(
              appendHistory(state.history, historyTicks),
              message.ticks
            ),
          }));
          break;
        }

        case 'update':
          for (const tick of message.ticks) {
            buffer[tick.area] = tick;
          }
          pendingHistory.push(...message.ticks);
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
};
