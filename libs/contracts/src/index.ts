export type MarketArea = 'DE' | 'FR' | 'NL' | 'AT';

export type PriceTick = {
  area: MarketArea;
  price: number; // €/MWh
  timestamp: number; // ms since epoch
};
