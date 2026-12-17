import { useState } from 'react';
import GridLayout, { WidthProvider, type Layout } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import { Widget, WIDGET_DRAG_HANDLE_CLASS } from '@power-desk/ui';
import { PricesTable } from '../prices/prices-table';
import { PriceChartPanel } from '../prices/price-chart-panel';
import { Button, Space, Tag, Typography } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import { TradesTable } from '../trades/trades-table';

const Grid = WidthProvider(GridLayout);

const IS_DEMO = import.meta.env.VITE_FEED_MODE === 'demo';

const LAYOUT_STORAGE_KEY = 'power-desk.layout.v2';

const DEFAULT_LAYOUT: Layout[] = [
  { i: 'prices', x: 0, y: 0, w: 5, h: 10, minW: 3, minH: 6 },
  { i: 'chart', x: 5, y: 0, w: 7, h: 12, minW: 4, minH: 8 },
  { i: 'trades', x: 0, y: 12, w: 12, h: 16, minW: 5, minH: 8 },
];

const loadLayout = (): Layout[] => {
  try {
    const saved = localStorage.getItem(LAYOUT_STORAGE_KEY);
    return saved ? (JSON.parse(saved) as Layout[]) : DEFAULT_LAYOUT;
  } catch {
    return DEFAULT_LAYOUT;
  }
};

const saveLayout = (layout: Layout[]) => {
  try {
    localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(layout));
  } catch {
    // storage unavailable (private mode, quota): the layout just won't persist
  }
};

const clearSavedLayout = () => {
  try {
    localStorage.removeItem(LAYOUT_STORAGE_KEY);
  } catch {
    // storage unavailable: nothing to clear
  }
};

export const Dashboard = () => {
  const [layout, setLayout] = useState<Layout[]>(loadLayout);

  const handleLayoutChange = (nextLayout: Layout[]) => {
    setLayout(nextLayout);
    saveLayout(nextLayout);
  };

  const handleResetLayout = () => {
    clearSavedLayout();
    setLayout(DEFAULT_LAYOUT);
  };

  return (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 16,
        }}
      >
        <Space align="center">
          <Typography.Title level={2} style={{ margin: 0 }}>
            Dashboard
          </Typography.Title>
          {IS_DEMO && <Tag color="blue">Demo · simulated data</Tag>}
        </Space>
        <Button icon={<ReloadOutlined />} onClick={handleResetLayout}>
          Reset layout
        </Button>
      </div>
      <Grid
        layout={layout}
        cols={12}
        rowHeight={30}
        draggableHandle={`.${WIDGET_DRAG_HANDLE_CLASS}`}
        onLayoutChange={handleLayoutChange}
      >
        <div key="prices">
          <Widget title="Spot prices">
            <PricesTable />
          </Widget>
        </div>
        <div key="chart">
          <Widget title="Price chart">
            <PriceChartPanel />
          </Widget>
        </div>
        <div key="trades">
          <Widget title="Trades">
            <TradesTable />
          </Widget>
        </div>
      </Grid>
    </>
  );
};
