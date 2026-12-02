// Uncomment this line to use CSS modules
// import styles from './app.module.css';
import { AppLayout } from '@power-desk/ui';
import { useState } from 'react';

export const App = () => {
  const [isDark, setIsDark] = useState(false);

  return (
    <AppLayout isDark={isDark} onToggleTheme={setIsDark}>
      <h1>Dashboard</h1>
    </AppLayout>
  );
};

export default App;
