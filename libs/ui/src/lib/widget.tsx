import type { ReactNode } from 'react';
import { Button, Card, Result } from 'antd';
import { ErrorBoundary } from './error-boundary';

type WidgetProps = {
  title: string;
  extra?: ReactNode;
  children: ReactNode;
};

export const Widget = ({ title, extra, children }: WidgetProps) => {
  return (
    <Card title={title} extra={extra} size="small">
      <ErrorBoundary
        fallback={(error, reset) => (
          <Result
            status="warning"
            title="Widget unavailable"
            subTitle={error.message}
            extra={<Button onClick={reset}>Retry</Button>}
          />
        )}
      >
        {children}
      </ErrorBoundary>
    </Card>
  );
};
