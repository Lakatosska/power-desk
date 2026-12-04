import { WebSocketServer, WebSocket } from 'ws';

type PriceTick = {
  area: string;
  price: number; // €/MWh
  timestamp: number;
};

const PORT = 8080;
const TICK_MS = 500;
const AREAS = ['DE', 'FR', 'NL', 'AT'];
const INITIAL_PRICE = 80;

const prices = new Map<string, number>(
  AREAS.map((area) => [area, INITIAL_PRICE])
);

const toMessage = (area: string, price: number, timestamp: number): string =>
  JSON.stringify({ area, price, timestamp } satisfies PriceTick);

const nextPrice = (current: number): number => {
  const change = (Math.random() - 0.5) * 4;
  return Math.round((current + change) * 100) / 100;
};

const wss = new WebSocketServer({ port: PORT });

wss.on('connection', (socket) => {
  console.log(`Client connected. Total: ${wss.clients.size}`);

  const timestamp = Date.now();
  for (const [area, price] of prices) {
    socket.send(toMessage(area, price, timestamp));
  }

  socket.on('close', () => {
    console.log(`Client disconnected. Total: ${wss.clients.size}`);
  });

  socket.on('error', (error) => {
    console.error('Socket error:', error.message);
  });
});

setInterval(() => {
  const timestamp = Date.now();

  for (const [area, current] of prices) {
    const price = nextPrice(current);
    prices.set(area, price);

    const message = toMessage(area, price, timestamp);

    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    }
  }
}, TICK_MS);

console.log(`Mock price server running on ws://localhost:${PORT}`);
