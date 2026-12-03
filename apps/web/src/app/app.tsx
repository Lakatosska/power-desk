import { useState } from 'react';
import { ConfigProvider, theme, Typography } from 'antd';
import { AppLayout } from '@power-desk/ui';

export const App = () => {
  const [isDark, setIsDark] = useState(false);

  return (
    <ConfigProvider
      theme={{
        algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
      }}
    >
      <AppLayout isDark={isDark} onToggleTheme={setIsDark}>
        <Typography.Title level={2}>Dashboard</Typography.Title>
      </AppLayout>
    </ConfigProvider>
  );
};

export default App;
