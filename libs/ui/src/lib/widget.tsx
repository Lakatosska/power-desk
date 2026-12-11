import type { ReactNode } from 'react';
import { Button, Card, Result } from 'antd';
import { ErrorBoundary } from './error-boundary';

export const WIDGET_DRAG_HANDLE_CLASS = 'widget-drag-handle';

type WidgetProps = {
  title: string;
  extra?: ReactNode;
  children: ReactNode;
};

export const Widget = ({ title, extra, children }: WidgetProps) => {
  return (
    <Card
      title={
        <span className={WIDGET_DRAG_HANDLE_CLASS} style={{ cursor: 'move' }}>
          {title}
        </span>
      }
      extra={extra}
      size="small"
      style={{ height: '100%', display: 'flex', flexDirection: 'column' }}
      styles={{ body: { flex: 1, minHeight: 0, overflow: 'auto' } }}
    >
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
