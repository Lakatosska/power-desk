import type { PriceTick, ServerMessage, Trade } from '@power-desk/contracts';
import {
  priceStore,
  type ConnectionStatus,
  type PricesByArea,
} from './price-store';
import { appendHistory, prependTrades, toPricesByArea } from './history';

const INITIAL_RETRY_MS = 1000;
const MAX_RETRY_MS = 10_000;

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
  let pendingTrades: Trade[] = [];

  const flush = () => {
    frameId = null;
    const updates = buffer;
    const historyTicks = pendingHistory;
    const newTrades = pendingTrades;
    buffer = {};
    pendingHistory = [];
    pendingTrades = [];
    priceStore.setState((state) => ({
      ...state,
      prices: { ...state.prices, ...updates },
      history: appendHistory(state.history, historyTicks),
      trades:
        newTrades.length > 0
          ? prependTrades(state.trades, newTrades)
          : state.trades,
    }));
  };

  const scheduleFlush = () => {
    if (frameId === null) {
      frameId = requestAnimationFrame(flush);
    }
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
          scheduleFlush();
          break;

        case 'trades':
          pendingTrades.push(...message.trades);
          scheduleFlush();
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
