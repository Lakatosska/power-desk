import { Layout, Switch, Typography } from "antd";

type AppLayoutProps = {
  isDark: boolean;
  onToggleTheme: (dark: boolean) => void;
  children: React.ReactNode;
};

export const AppLayout = ({ isDark, onToggleTheme, children }: AppLayoutProps) => {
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
      <Layout.Content>{children}</Layout.Content>
    </Layout>
  );
};