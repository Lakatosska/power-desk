# Power Desk

A real-time energy trading dashboard: live spot prices, price charts and a trade blotter for European power markets, streamed over **STOMP on WebSockets**. The mock backend exists in two interchangeable implementations: **Node.js** and **Kotlin with Vert.x**.

[![CI](https://github.com/Lakatosska/power-desk/actions/workflows/ci.yml/badge.svg)](https://github.com/Lakatosska/power-desk/actions/workflows/ci.yml)

**Live demo:** https://lakatosska.github.io/power-desk/

> The demo runs a simulated market feed directly in the browser, so it works without a backend. All prices and trades are randomly generated.

![Power Desk dashboard](docs/screenshot.png)

## Features

- **Live spot prices** for four market areas (DE, FR, NL, AT) with connection status
- **Live price chart** per market area, with up to two minutes of history
- **Trade blotter** with thousands of rows, newest on top
- **Customizable dashboard**: drag, resize and reset widgets; the layout is persisted per browser
- **Light and dark theme**
- **Resilient connection**: automatic reconnect, fresh snapshot after every reconnect, stale data is visibly dimmed
- **Isolated widgets**: an error in one widget shows a fallback with a retry button instead of crashing the whole page
- **Two backends, one protocol**: the web client works unchanged against the Node.js and the Kotlin/Vert.x server

## Tech stack

| Area | Tools |
|---|---|
| Frontend | React, TypeScript, Vite, Ant Design |
| State | Redux Toolkit (app state), TanStack Store (high-frequency stream data) |
| Real-time | STOMP over WebSocket (`@stomp/stompjs`) |
| Charts & tables | Lightweight Charts, Ant Design virtual table, react-grid-layout |
| Mock backend (Node.js) | Node.js, `ws`, minimal hand-written STOMP broker |
| Mock backend (Kotlin) | Kotlin, Eclipse Vert.x 5, Maven, minimal hand-written STOMP broker |
| Monorepo | Nx, pnpm workspaces |
| Testing | Vitest, React Testing Library, Cypress |
| Delivery | Docker, Nginx, Docker Compose, GitHub Actions, GitHub Pages |

## Architecture

```mermaid
flowchart LR
  subgraph Backends["Mock backends (interchangeable)"]
    Node["mock-server<br/>Node.js + ws"]
    Kotlin["mock-server-kotlin<br/>Kotlin + Vert.x"]
  end

  subgraph Browser["web"]
    Stomp["STOMP feed"] --> Proc["Feed processor<br/>buffering, batching, history"]
    Demo["Demo feed<br/>(GitHub Pages)"] --> Proc
    Proc --> Store["priceStore<br/>TanStack Store"]
    Store --> Table["Spot prices"]
    Store --> Chart["Price chart"]
    Store --> Trades["Trade blotter"]
  end

  Node -- "/topic/prices<br/>/topic/trades" --> Stomp
  Kotlin -- "/topic/prices<br/>/topic/trades" --> Stomp
```

The transport layer is separated from message processing: the same processor handles messages from either STOMP server and from the in-browser demo feed, and none of the UI code knows which one is active.

Both servers implement the same protocol: a snapshot of current prices on subscription to `/topic/prices`, then batched price updates and trades every 500 ms. The Cypress end-to-end tests pass against both.

### Monorepo structure

```
apps/
  web/                  React application
  mock-server/          Node.js STOMP server with simulated market data
  mock-server-kotlin/   Kotlin + Vert.x STOMP server (Maven project)
libs/
  contracts/            Shared message types used by the TypeScript server and client
  realtime/             Feeds, message processing and the price store
  store/                Redux Toolkit store (theme)
  ui/                   Shared UI: layout, widget card, error boundary
```

## Performance decisions

The dashboard is designed for frequent updates:

- **Server-side batching**: one message per tick with all price changes instead of one message per market area.
- **Frame batching on the client**: incoming messages are buffered and applied to the store at most once per animation frame (`requestAnimationFrame`).
- **Coalescing for current prices, full history for charts**: the table only needs the latest price per area, while chart history keeps every tick, including while the tab is in the background.
- **Selective subscriptions**: components subscribe to the slice of the store they need, and unchanged data keeps its reference, so unaffected components do not re-render.
- **Chart updates bypass React rendering**: the chart subscribes to the store directly and appends points through the charting API.
- **Virtualized trade blotter**: only visible rows are rendered, keeping the DOM small regardless of how many trades arrive.
- **Bounded memory**: history and trades are capped (240 points per area, 10,000 trades).

## Getting started

Requirements: Node.js 22 and pnpm 9.15. For the Kotlin backend additionally JDK 25 (Maven is downloaded automatically by the Maven Wrapper).

```bash
pnpm install
```

Start **one** of the backends (both listen on port 8080), then the app:

```bash
# Node.js backend
pnpm nx serve mock-server

# or Kotlin backend
cd apps/mock-server-kotlin
./mvnw clean compile exec:java     # Windows: .\mvnw.cmd clean compile exec:java
```

```bash
pnpm nx serve web
```

Open http://localhost:4200.

### Demo mode (no backend)

```bash
VITE_FEED_MODE=demo pnpm nx serve web
```

On Windows PowerShell:

```powershell
$env:VITE_FEED_MODE = 'demo'
pnpm nx serve web
```

### Docker

```bash
docker compose up --build
```

Open http://localhost:3000. The app is served by Nginx, the Node.js mock server runs in a separate container.

## Testing

```bash
pnpm nx run-many -t test       # unit and component tests (Vitest)
pnpm nx e2e web                # end-to-end tests (Cypress), requires a running backend
pnpm nx run-many -t lint typecheck test build
```

- **Unit tests** for pure logic: price history, trade list, Redux reducer.
- **Component tests** with React Testing Library: widget error handling, prices table driven by the store.
- **End-to-end tests** with Cypress against a real STOMP server: live prices, trades, chart area switching, theme toggle. They pass against both the Node.js and the Kotlin backend.

## CI/CD

Every push and pull request runs lint, type checks, tests and builds for the projects affected by the change (`nx affected`). After a successful run on `main`, the demo build is deployed to GitHub Pages.

## Known trade-offs and next steps

- The message contract is defined twice: in `libs/contracts` (TypeScript) and in the Kotlin server. A shared schema (for example JSON Schema or AsyncAPI) could generate types for both.
- The Kotlin server is not yet part of the Nx workspace, CI or Docker Compose; it is built and run with Maven directly.
- Both STOMP brokers are intentionally minimal and implement only what the client needs. A production Vert.x service would use the official `vertx-stomp` module.
- The market simulation exists in several places (Node.js server, Kotlin server, demo feed).
- The STOMP client uses the library's fixed reconnect delay instead of exponential backoff with jitter.
- Incoming messages are cast to their types without runtime validation; a schema library such as zod would make the client safer.
- The Node.js mock server Docker image includes all workspace dependencies; it could be slimmed down with `pnpm deploy`.
- The main bundle could be split (lazy-loaded widgets, separate vendor chunks).

---

This is a personal learning project. Market data is simulated and not connected to any exchange.
