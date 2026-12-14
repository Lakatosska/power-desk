export type MarketArea = 'DE' | 'FR' | 'NL' | 'AT';

export type PriceTick = {
  area: MarketArea;
  price: number; // €/MWh
  timestamp: number; // ms since epoch
};

export type ServerMessage =
  | { type: 'snapshot'; ticks: PriceTick[] }
  | { type: 'update'; ticks: PriceTick[] }
  | { type: 'trades'; trades: Trade[] };

export type TradeSide = 'buy' | 'sell';

export type Trade = {
  id: string;
  area: MarketArea;
  side: TradeSide;
  price: number; // €/MWh
  volume: number; // MW
  timestamp: number; // ms since epoch
};
