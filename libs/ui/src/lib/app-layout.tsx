import type { ReactNode } from 'react';
import {
  DashboardOutlined,
  SettingOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import { Layout, Menu, Switch, Typography, type MenuProps } from 'antd';

type AppLayoutProps = {
  isDark: boolean;
  onToggleTheme: (dark: boolean) => void;
  children: ReactNode;
};

const menuItems: MenuProps['items'] = [
  { key: 'dashboard', icon: <DashboardOutlined />, label: 'Dashboard' },
  { key: 'trades', icon: <UnorderedListOutlined />, label: 'Trades' },
  { key: 'settings', icon: <SettingOutlined />, label: 'Settings' },
];

export const AppLayout = ({
  isDark,
  onToggleTheme,
  children,
}: AppLayoutProps) => {
  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Typography.Title level={4} style={{ color: '#fff', margin: 0 }}>
          Power Desk
        </Typography.Title>
        <Switch
          checked={isDark}
          onChange={onToggleTheme}
          checkedChildren="Dark"
          unCheckedChildren="Light"
        />
      </Layout.Header>
      <Layout>
        <Layout.Sider theme="light" width={200} collapsible>
          <Menu
            mode="inline"
            items={menuItems}
            defaultSelectedKeys={['dashboard']}
            style={{ height: '100%' }}
          />
        </Layout.Sider>
        <Layout.Content style={{ padding: 24 }}>{children}</Layout.Content>
      </Layout>
    </Layout>
  );
};
