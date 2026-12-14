import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PriceTick, ServerMessage } from '@power-desk/contracts';
import { startPriceFeed } from './price-feed';
import { priceStore } from './price-store';

class FakeWebSocket {
  static instances: FakeWebSocket[] = [];

  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  closed = false;

  constructor(public url: string) {
    FakeWebSocket.instances.push(this);
  }

  close() {
    this.closed = true;
    this.onclose?.();
  }

  // helpers for tests
  open() {
    this.onopen?.();
  }

  receive(message: ServerMessage) {
    this.onmessage?.({ data: JSON.stringify(message) });
  }

  drop() {
    this.onclose?.();
  }
}

const latestSocket = () =>
  FakeWebSocket.instances[FakeWebSocket.instances.length - 1];

let frameCallbacks: FrameRequestCallback[] = [];

const runAnimationFrame = () => {
  const callbacks = frameCallbacks;
  frameCallbacks = [];
  for (const callback of callbacks) {
    callback(performance.now());
  }
};

const tick = (
  area: PriceTick['area'],
  timestamp: number,
  price = 80
): PriceTick => ({
  area,
  price,
  timestamp,
});

const initialState = priceStore.state;
let stop: () => void;

beforeEach(() => {
  FakeWebSocket.instances = [];
  frameCallbacks = [];
  priceStore.setState(() => initialState);

  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0.5);
  vi.stubGlobal('WebSocket', FakeWebSocket);
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frameCallbacks.push(callback);
    return frameCallbacks.length;
  });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());

  stop = startPriceFeed('ws://test');
});

afterEach(() => {
  stop();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('startPriceFeed', () => {
  it('connects and reports status', () => {
    expect(priceStore.state.status).toBe('connecting');

    latestSocket().open();

    expect(priceStore.state.status).toBe('connected');
  });

  it('applies a snapshot immediately', () => {
    latestSocket().receive({ type: 'snapshot', ticks: [tick('DE', 1000, 75)] });

    expect(priceStore.state.prices.DE?.price).toBe(75);
    expect(priceStore.state.history.DE).toEqual([{ time: 1000, value: 75 }]);
  });

  it('batches updates until the next animation frame', () => {
    const socket = latestSocket();

    socket.receive({ type: 'update', ticks: [tick('DE', 1000, 81)] });
    socket.receive({ type: 'update', ticks: [tick('DE', 1500, 82)] });

    expect(priceStore.state.prices.DE).toBeUndefined();

    runAnimationFrame();

    expect(priceStore.state.prices.DE?.price).toBe(82);
    expect(priceStore.state.history.DE?.map((point) => point.time)).toEqual([
      1000, 1500,
    ]);
  });

  it('does not duplicate history across frames', () => {
    const socket = latestSocket();

    socket.receive({ type: 'update', ticks: [tick('DE', 1000)] });
    runAnimationFrame();
    socket.receive({ type: 'update', ticks: [tick('DE', 1500)] });
    runAnimationFrame();

    expect(priceStore.state.history.DE?.map((point) => point.time)).toEqual([
      1000, 1500,
    ]);
  });

  it('reconnects with exponential backoff', () => {
    latestSocket().drop();
    expect(priceStore.state.status).toBe('disconnected');
    expect(FakeWebSocket.instances).toHaveLength(1);

    vi.advanceTimersByTime(999);
    expect(FakeWebSocket.instances).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect(FakeWebSocket.instances).toHaveLength(2);

    latestSocket().drop();
    vi.advanceTimersByTime(1999);
    expect(FakeWebSocket.instances).toHaveLength(2);

    vi.advanceTimersByTime(1);
    expect(FakeWebSocket.instances).toHaveLength(3);
  });

  it('stops reconnecting after stop() is called', () => {
    const socket = latestSocket();

    stop();
    vi.advanceTimersByTime(60_000);

    expect(socket.closed).toBe(true);
    expect(FakeWebSocket.instances).toHaveLength(1);
  });
});
