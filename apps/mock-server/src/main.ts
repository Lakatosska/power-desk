import { WebSocketServer, WebSocket } from 'ws';
import type {
  MarketArea,
  PriceTick,
  ServerMessage,
} from '@power-desk/contracts';

const PORT = 8080;
const TICK_MS = 500;
const AREAS: MarketArea[] = ['DE', 'FR', 'NL', 'AT'];
const INITIAL_PRICE = 80;

const prices = new Map<MarketArea, number>(
  AREAS.map((area) => [area, INITIAL_PRICE])
);

const nextPrice = (current: number): number => {
  const change = (Math.random() - 0.5) * 4;
  return Math.round((current + change) * 100) / 100;
};

const currentTicks = (timestamp: number): PriceTick[] =>
  Array.from(prices, ([area, price]) => ({ area, price, timestamp }));

const send = (socket: WebSocket, message: ServerMessage): void => {
  socket.send(JSON.stringify(message));
};

const wss = new WebSocketServer({ port: PORT });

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

  const message: ServerMessage = {
    type: 'update',
    ticks: currentTicks(Date.now()),
  };
  const payload = JSON.stringify(message);

  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}, TICK_MS);

console.log(`Mock price server running on ws://localhost:${PORT}`);
