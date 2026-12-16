import { Client, type IMessage } from '@stomp/stompjs';
import type { PriceTick, ServerMessage, Trade } from '@power-desk/contracts';
import { appendHistory, prependTrades, toPricesByArea } from './history';
import { priceStore, type ConnectionStatus, type PricesByArea } from './price-store';

const PRICES_DESTINATION = '/topic/prices';
const TRADES_DESTINATION = '/topic/trades';
const RECONNECT_DELAY_MS = 1000;

const setStatus = (status: ConnectionStatus) => {
  priceStore.setState((state) => ({ ...state, status }));
};

export const startPriceFeed = (url: string): (() => void) => {
  let buffer: PricesByArea = {};
  let pendingHistory: PriceTick[] = [];
  let pendingTrades: Trade[] = [];
  let frameId: number | null = null;
  let disposed = false;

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
      trades: newTrades.length > 0 ? prependTrades(state.trades, newTrades) : state.trades,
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
          history: appendHistory(appendHistory(state.history, historyTicks), message.ticks),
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

  const onStompMessage = (frame: IMessage) => {
    handleMessage(JSON.parse(frame.body) as ServerMessage);
  };

  const client = new Client({
    brokerURL: url,
    reconnectDelay: RECONNECT_DELAY_MS,
    heartbeatIncoming: 0,
    heartbeatOutgoing: 0,
    beforeConnect: () => {
      setStatus('connecting');
    },
    onConnect: () => {
      setStatus('connected');
      client.subscribe(PRICES_DESTINATION, onStompMessage);
      client.subscribe(TRADES_DESTINATION, onStompMessage);
    },
    onWebSocketClose: () => {
      if (!disposed) {
        setStatus('disconnected');
      }
    },
    onStompError: (frame) => {
      console.error('STOMP error:', frame.headers['message'], frame.body);
    },
  });

  client.activate();

  return () => {
    disposed = true;
    if (frameId !== null) {
      cancelAnimationFrame(frameId);
    }
    void client.deactivate();
  };
};