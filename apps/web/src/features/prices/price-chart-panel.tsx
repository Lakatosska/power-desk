import { useState } from 'react';
import { Segmented, Space } from 'antd';
import type { MarketArea } from '@power-desk/contracts';
import { PriceChart } from './price-chart';

const AREA_OPTIONS: MarketArea[] = ['DE', 'FR', 'NL', 'AT'];

export const PriceChartPanel = () => {
  const [area, setArea] = useState<MarketArea>('DE');

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Segmented<MarketArea>
        options={AREA_OPTIONS}
        value={area}
        onChange={setArea}
      />
      <PriceChart area={area} />
    </Space>
  );
};
