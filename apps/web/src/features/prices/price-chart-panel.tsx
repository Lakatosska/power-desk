import { useState } from 'react';
import { Segmented } from 'antd';
import type { MarketArea } from '@power-desk/contracts';
import { PriceChart } from './price-chart';

const AREA_OPTIONS: MarketArea[] = ['DE', 'FR', 'NL', 'AT'];

export const PriceChartPanel = () => {
  const [area, setArea] = useState<MarketArea>('DE');

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        height: '100%',
      }}
    >
      <Segmented<MarketArea>
        options={AREA_OPTIONS}
        value={area}
        onChange={setArea}
      />
      <PriceChart area={area} />
    </div>
  );
};
