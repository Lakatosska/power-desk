import { useEffect } from 'react';
import { ConfigProvider, theme } from 'antd';
import { startDemoFeed, startStompFeed } from '@power-desk/realtime';
import { AppLayout } from '@power-desk/ui';
import {
  setThemeMode,
  useAppDispatch,
  useAppSelector,
} from '@power-desk/store';
import { Dashboard } from '../features/dashboard/dashboard';

const FEED_MODE = import.meta.env.VITE_FEED_MODE ?? 'stomp';
const PRICE_FEED_URL =
  import.meta.env.VITE_PRICE_FEED_URL ?? 'ws://localhost:8080';

export const App = () => {
  const mode = useAppSelector((state) => state.theme.mode);
  const dispatch = useAppDispatch();

  const isDark = mode === 'dark';

  const onToggleTheme = (dark: boolean) => {
    const nextMode = dark ? 'dark' : 'light';
    dispatch(setThemeMode(nextMode));
  };

  useEffect(() => {
    if (FEED_MODE === 'demo') {
      return startDemoFeed();
    } else {
      return startStompFeed(PRICE_FEED_URL);
    }
  }, []);

  return (
    <ConfigProvider
      theme={{
        algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
      }}
    >
      <AppLayout isDark={isDark} onToggleTheme={onToggleTheme}>
        <Dashboard />
      </AppLayout>
    </ConfigProvider>
  );
};

export default App;
