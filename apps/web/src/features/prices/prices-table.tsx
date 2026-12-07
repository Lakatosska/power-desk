import { Table, type TableColumnsType } from 'antd';
import type { PriceTick } from '@power-desk/contracts';
import { usePriceFeed } from './use-price-feed';

const columns: TableColumnsType<PriceTick> = [
  { title: 'Area', dataIndex: 'area', key: 'area' },
  {
    title: 'Price, €/MWh',
    dataIndex: 'price',
    key: 'price',
    render: (price: number) => price.toFixed(2),
  },
  {
    title: 'Updated',
    dataIndex: 'timestamp',
    key: 'timestamp',
    render: (timestamp: number) => new Date(timestamp).toLocaleTimeString(),
  },
];

export const PricesTable = () => {
  //console.count('PricesTable render');
  const prices = usePriceFeed();
  const rows = Object.values(prices);

  return (
    <Table<PriceTick>
      rowKey="area"
      columns={columns}
      dataSource={rows}
      pagination={false}
    />
  );
};
