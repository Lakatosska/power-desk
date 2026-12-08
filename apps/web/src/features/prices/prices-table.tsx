import {
  Badge,
  Space,
  Table,
  type BadgeProps,
  type TableColumnsType,
} from 'antd';
import type { PriceTick } from '@power-desk/contracts';
import {
  usePrices,
  useConnectionStatus,
  type ConnectionStatus,
} from '@power-desk/realtime';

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

const statusBadges: Record<
  ConnectionStatus,
  { status: BadgeProps['status']; text: string }
> = {
  connecting: { status: 'processing', text: 'Connecting…' },
  connected: { status: 'success', text: 'Live' },
  disconnected: { status: 'error', text: 'Disconnected, reconnecting…' },
};

export const PricesTable = () => {
  //console.count('PricesTable render');
  const prices = usePrices();
  const status = useConnectionStatus();
  const rows = Object.values(prices);
  const badge = statusBadges[status];

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Badge status={badge.status} text={badge.text} />
      <Table<PriceTick>
        rowKey="area"
        columns={columns}
        dataSource={rows}
        pagination={false}
        style={{ opacity: status === 'connected' ? 1 : 0.5 }}
      />
    </Space>
  );
};
