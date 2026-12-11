import { useState } from 'react';
import GridLayout, { WidthProvider, type Layout } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import { Widget, WIDGET_DRAG_HANDLE_CLASS } from '@power-desk/ui';
import { PricesTable } from '../prices/prices-table';
import { PriceChartPanel } from '../prices/price-chart-panel';

const Grid = WidthProvider(GridLayout);

const LAYOUT_STORAGE_KEY = 'power-desk.layout.v1';

const DEFAULT_LAYOUT: Layout[] = [
  { i: 'prices', x: 0, y: 0, w: 5, h: 10, minW: 3, minH: 6 },
  { i: 'chart', x: 5, y: 0, w: 7, h: 12, minW: 4, minH: 8 },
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

export const Dashboard = () => {
  const [layout, setLayout] = useState<Layout[]>(loadLayout);

  const handleLayoutChange = (nextLayout: Layout[]) => {
    setLayout(nextLayout);
    saveLayout(nextLayout);
  };

  return (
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
    </Grid>
  );
};
