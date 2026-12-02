type AppLayoutProps = {
  isDark: boolean;
  onToggleTheme: (dark: boolean) => void;
  children: React.ReactNode;
};