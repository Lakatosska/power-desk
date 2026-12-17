import { WebSocketServer, WebSocket } from 'ws';
// Type-only import: erased at build time, so contracts is not needed at runtime.
// eslint-disable-next-line @nx/enforce-module-boundaries
import type {
  MarketArea,
  PriceTick,
  ServerMessage,
  Trade,
} from '@power-desk/contracts';

const PORT = 8080;
const TICK_MS = 500;
const AREAS: MarketArea[] = ['DE', 'FR', 'NL', 'AT'];
const INITIAL_PRICE = 80;

const MAX_TRADES_PER_TICK = 100;
let nextTradeId = 1;

const PRICES_DESTINATION = '/topic/prices';
const TRADES_DESTINATION = '/topic/trades';

type StompFrame = {
  command: string;
  headers: Record<string, string>;
  body: string;
};

const serializeFrame = (command: string, headers: Record<string, string>, body = ''): string => {
  const lines = [command, ...Object.entries(headers).map(([key, value]) => `${key}:${value}`)];
  return `${lines.join('\n')}\n\n${body}\0`;
};

const parseFrames = (data: string): StompFrame[] =>
  data
    .split('\0')
    .map((raw) => raw.replace(/^\s+/, ''))
    .filter((raw) => raw.length > 0)
    .map((raw) => {
      const [head, ...bodyParts] = raw.split('\n\n');
      const [command, ...headerLines] = head.split('\n');
      const headers = Object.fromEntries(
        headerLines.map((line) => {
          const separator = line.indexOf(':');
          return [line.slice(0, separator), line.slice(separator + 1)];
        }),
      );
      return { command, headers, body: bodyParts.join('\n\n') };
    });

const prices = new Map<MarketArea, number>(
  AREAS.map((area) => [area, INITIAL_PRICE])
);

const nextPrice = (current: number): number => {
  const change = (Math.random() - 0.5) * 4;
  return Math.round((current + change) * 100) / 100;
};

const currentTicks = (timestamp: number): PriceTick[] =>
  Array.from(prices, ([area, price]) => ({ area, price, timestamp }));

const randomTrades = (timestamp: number): Trade[] =>
  Array.from(
    { length: Math.floor(Math.random() * (MAX_TRADES_PER_TICK + 1)) },
    (): Trade => {
      const area = AREAS[Math.floor(Math.random() * AREAS.length)];
      const marketPrice = prices.get(area) ?? INITIAL_PRICE;
      return {
        id: String(nextTradeId++),
        area,
        side: Math.random() < 0.5 ? 'buy' : 'sell',
        price: Math.round((marketPrice + (Math.random() - 0.5)) * 100) / 100,
        volume: Math.round(Math.random() * 500) / 10,
        timestamp,
      };
    }
  );

// const send = (socket: WebSocket, message: ServerMessage): void => {
//   socket.send(JSON.stringify(message));
// };

const wss = new WebSocketServer({ port: PORT });

// socket → (subscription id → destination)
const subscriptions = new Map<WebSocket, Map<string, string>>();
let nextMessageId = 1;

const sendMessage = (socket: WebSocket, subscriptionId: string, destination: string, payload: ServerMessage) => {
  socket.send(
    serializeFrame(
      'MESSAGE',
      {
        subscription: subscriptionId,
        destination,
        'message-id': String(nextMessageId++),
        'content-type': 'application/json',
      },
      JSON.stringify(payload),
    ),
  );
};

const publish = (destination: string, payload: ServerMessage) => {
  for (const [socket, socketSubscriptions] of subscriptions) {
    if (socket.readyState !== WebSocket.OPEN) {
      continue;
    }
    for (const [subscriptionId, subscribedDestination] of socketSubscriptions) {
      if (subscribedDestination === destination) {
        sendMessage(socket, subscriptionId, destination, payload);
      }
    }
  }
};

// const broadcast = (message: ServerMessage): void => {
//   const payload = JSON.stringify(message);
//   for (const client of wss.clients) {
//     if (client.readyState === WebSocket.OPEN) {
//       client.send(payload);
//     }
//   }
// };

const handleFrame = (socket: WebSocket, frame: StompFrame) => {
  switch (frame.command) {
    case 'CONNECT':
    case 'STOMP':
      socket.send(serializeFrame('CONNECTED', { version: '1.2', 'heart-beat': '0,0' }));
      break;

    case 'SUBSCRIBE': {
      const { id, destination } = frame.headers;
      subscriptions.get(socket)?.set(id, destination);
      if (destination === PRICES_DESTINATION) {
        sendMessage(socket, id, destination, { type: 'snapshot', ticks: currentTicks(Date.now()) });
      }
      break;
    }

    case 'UNSUBSCRIBE':
      subscriptions.get(socket)?.delete(frame.headers.id);
      break;

    case 'DISCONNECT':
      if (frame.headers.receipt) {
        socket.send(serializeFrame('RECEIPT', { 'receipt-id': frame.headers.receipt }));
      }
      socket.close();
      break;

    default:
      console.warn(`Unsupported STOMP command: ${frame.command}`);
  }
};

wss.on('connection', (socket) => {
  subscriptions.set(socket, new Map());
  console.log(`Client connected. Total: ${wss.clients.size}`);

  socket.on('message', (data) => {
    for (const frame of parseFrames(data.toString())) {
      handleFrame(socket, frame);
    }
  });

  socket.on('close', () => {
    subscriptions.delete(socket);
    console.log(`Client disconnected. Total: ${wss.clients.size}`);
  });

  socket.on('error', (error) => {
    console.error('Socket error:', error.message);
  });
});

setInterval(() => {
  for (const [area, current] of prices) {
    prices.set(area, nextPrice(current));
  }

  const timestamp = Date.now();
  publish(PRICES_DESTINATION, { type: 'update', ticks: currentTicks(timestamp) });

  const trades = randomTrades(timestamp);
  if (trades.length > 0) {
    publish(TRADES_DESTINATION, { type: 'trades', trades });
  }
}, TICK_MS);

console.log(`Mock STOMP server running on ws://localhost:${PORT}`);
