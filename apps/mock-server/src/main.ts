import { WebSocketServer, WebSocket } from 'ws';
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

const send = (socket: WebSocket, message: ServerMessage): void => {
  socket.send(JSON.stringify(message));
};

const wss = new WebSocketServer({ port: PORT });

const broadcast = (message: ServerMessage): void => {
  const payload = JSON.stringify(message);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
};

wss.on('connection', (socket) => {
  console.log(`Client connected. Total: ${wss.clients.size}`);

  send(socket, { type: 'snapshot', ticks: currentTicks(Date.now()) });

  socket.on('close', () => {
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
  broadcast({ type: 'update', ticks: currentTicks(timestamp) });

  const trades = randomTrades(timestamp);
  if (trades.length > 0) {
    broadcast({ type: 'trades', trades });
  }
}, TICK_MS);

console.log(`Mock price server running on ws://localhost:${PORT}`);
