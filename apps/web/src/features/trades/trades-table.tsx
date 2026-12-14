import { Table, Typography, type TableColumnsType } from 'antd';
import type { Trade, TradeSide } from '@power-desk/contracts';
import { useTrades } from '@power-desk/realtime';

const columns: TableColumnsType<Trade> = [
  {
    title: 'Time',
    dataIndex: 'timestamp',
    width: 110,
    render: (timestamp: number) => new Date(timestamp).toLocaleTimeString(),
  },
  { title: 'Area', dataIndex: 'area', width: 70 },
  {
    title: 'Side',
    dataIndex: 'side',
    width: 70,
    render: (side: TradeSide) => (
      <Typography.Text type={side === 'buy' ? 'success' : 'danger'}>
        {side.toUpperCase()}
      </Typography.Text>
    ),
  },
  {
    title: 'Price, €/MWh',
    dataIndex: 'price',
    width: 120,
    align: 'right',
    render: (price: number) => price.toFixed(2),
  },
  {
    title: 'Volume, MW',
    dataIndex: 'volume',
    width: 110,
    align: 'right',
    render: (volume: number) => volume.toFixed(1),
  },
];

export const TradesTable = () => {
  const trades = useTrades();

  return (
    <Table<Trade>
      virtual
      size="small"
      rowKey="id"
      columns={columns}
      dataSource={trades}
      pagination={false}
      scroll={{ x: 480, y: 400 }}
    />
  );
};
