import { useEffect } from 'react';
import { ConfigProvider, theme, Typography } from 'antd';
import { startPriceFeed } from '@power-desk/realtime';
import { AppLayout, Widget } from '@power-desk/ui';
import {
  setThemeMode,
  useAppDispatch,
  useAppSelector,
} from '@power-desk/store';
import { PricesTable } from '../features/prices/prices-table';
import { PriceChartPanel } from '../features/prices/price-chart-panel';

const PRICE_FEED_URL = 'ws://localhost:8080';

export const App = () => {
  const mode = useAppSelector((state) => state.theme.mode);
  const dispatch = useAppDispatch();

  const isDark = mode === 'dark';

  const onToggleTheme = (dark: boolean) => {
    const nextMode = dark ? 'dark' : 'light';
    dispatch(setThemeMode(nextMode));
  };

  useEffect(() => startPriceFeed(PRICE_FEED_URL), []);

  return (
    <ConfigProvider
      theme={{
        algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
      }}
    >
      <AppLayout isDark={isDark} onToggleTheme={onToggleTheme}>
        <Typography.Title level={2}>Dashboard</Typography.Title>
        <Widget title="Spot prices">
          <PricesTable />
        </Widget>
        <Widget title="Price chart">
          <PriceChartPanel />
        </Widget>
      </AppLayout>
    </ConfigProvider>
  );
};

export default App;
