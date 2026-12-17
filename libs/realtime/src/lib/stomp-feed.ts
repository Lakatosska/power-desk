import { Client, type IMessage } from '@stomp/stompjs';
import type { ServerMessage } from '@power-desk/contracts';
import { createFeedProcessor, setConnectionStatus } from './feed-processor';

const PRICES_DESTINATION = '/topic/prices';
const TRADES_DESTINATION = '/topic/trades';
const RECONNECT_DELAY_MS = 1000;

export const startStompFeed = (url: string): (() => void) => {
  const processor = createFeedProcessor();
  let disposed = false;

  const onStompMessage = (frame: IMessage) => {
    processor.handleMessage(JSON.parse(frame.body) as ServerMessage);
  };

  const client = new Client({
    brokerURL: url,
    reconnectDelay: RECONNECT_DELAY_MS,
    heartbeatIncoming: 0,
    heartbeatOutgoing: 0,
    beforeConnect: () => {
      setConnectionStatus('connecting');
    },
    onConnect: () => {
      setConnectionStatus('connected');
      client.subscribe(PRICES_DESTINATION, onStompMessage);
      client.subscribe(TRADES_DESTINATION, onStompMessage);
    },
    onWebSocketClose: () => {
      if (!disposed) {
        setConnectionStatus('disconnected');
      }
    },
    onStompError: (frame) => {
      console.error('STOMP error:', frame.headers['message'], frame.body);
    },
  });

  client.activate();

  return () => {
    disposed = true;
    processor.dispose();
    void client.deactivate();
  };
};
