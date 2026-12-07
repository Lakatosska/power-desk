import { ConfigProvider, theme, Typography } from 'antd';
import { AppLayout } from '@power-desk/ui';
import {
  setThemeMode,
  useAppDispatch,
  useAppSelector,
} from '@power-desk/store';
import { PricesTable } from '../features/prices/prices-table';

export const App = () => {
  const mode = useAppSelector((state) => state.theme.mode);
  const dispatch = useAppDispatch();

  const isDark = mode === 'dark';

  const onToggleTheme = (dark: boolean) => {
    const nextMode = dark ? 'dark' : 'light';
    dispatch(setThemeMode(nextMode));
  };

  return (
    <ConfigProvider
      theme={{
        algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
      }}
    >
      <AppLayout isDark={isDark} onToggleTheme={onToggleTheme}>
        <Typography.Title level={2}>Dashboard</Typography.Title>
        <PricesTable />
      </AppLayout>
    </ConfigProvider>
  );
};

export default App;
