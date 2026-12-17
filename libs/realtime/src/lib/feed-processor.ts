import type { PriceTick, ServerMessage, Trade } from '@power-desk/contracts';
import { appendHistory, prependTrades, toPricesByArea } from './history';
import {
  priceStore,
  type ConnectionStatus,
  type PricesByArea,
} from './price-store';

export const setConnectionStatus = (status: ConnectionStatus) => {
  priceStore.setState((state) => ({ ...state, status }));
};

export type FeedProcessor = {
  handleMessage: (message: ServerMessage) => void;
  dispose: () => void;
};

export const createFeedProcessor = (): FeedProcessor => {
  let buffer: PricesByArea = {};
  let pendingHistory: PriceTick[] = [];
  let pendingTrades: Trade[] = [];
  let frameId: number | null = null;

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

  const handleMessage = (message: ServerMessage) => {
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

  const dispose = () => {
    if (frameId !== null) {
      cancelAnimationFrame(frameId);
      frameId = null;
    }
  };

  return { handleMessage, dispose };
};
