import { useEffect, useRef } from 'react';
import {
  createChart,
  LineSeries,
  type IChartApi,
  type Time,
  type UTCTimestamp,
} from 'lightweight-charts';
import type { MarketArea } from '@power-desk/contracts';
import { priceStore, type PricePoint } from '@power-desk/realtime';
import { useAppSelector } from '@power-desk/store';

type ChartPoint = ReturnType<typeof toChartPoint>;

const toChartData = (points: PricePoint[]): ChartPoint[] => {
  const result: ChartPoint[] = [];
  for (const point of points) {
    const chartPoint = toChartPoint(point);
    const last = result[result.length - 1];
    if (!last || chartPoint.time > last.time) {
      result.push(chartPoint);
    } else if (chartPoint.time === last.time) {
      result[result.length - 1] = chartPoint;
    }
  }
  return result;
};

const toChartPoint = (point: PricePoint) => ({
  time: Math.floor(point.time / 1000) as UTCTimestamp,
  value: point.value,
});

const formatLocalTime = (time: Time): string =>
  new Date((time as UTCTimestamp) * 1000).toLocaleTimeString();

type PriceChartProps = {
  area: MarketArea;
};

export const PriceChart = ({ area }: PriceChartProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const isDark = useAppSelector((state) => state.theme.mode === 'dark');

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const chart = createChart(container, {
      autoSize: true,
      timeScale: {
        timeVisible: true,
        secondsVisible: true,
        tickMarkFormatter: formatLocalTime,
      },
      localization: {
        timeFormatter: formatLocalTime,
      },
    });
    const series = chart.addSeries(LineSeries, { lineWidth: 2 });
    chartRef.current = chart;

    const initialPoints = priceStore.state.history[area] ?? [];
    series.setData(toChartData(initialPoints));
    let lastTime = initialPoints[initialPoints.length - 1]?.time ?? 0;

    const subscription = priceStore.subscribe(() => {
      const points = priceStore.state.history[area] ?? [];
      for (const point of points) {
        if (point.time > lastTime) {
          series.update(toChartPoint(point));
          lastTime = point.time;
        }
      }
    });

    return () => {
      subscription.unsubscribe();
      chart.remove();
      chartRef.current = null;
    };
  }, [area]);

  useEffect(() => {
    chartRef.current?.applyOptions({
      layout: {
        background: { color: isDark ? '#141414' : '#ffffff' },
        textColor: isDark ? '#d9d9d9' : '#262626',
      },
      grid: {
        vertLines: { color: isDark ? '#303030' : '#f0f0f0' },
        horzLines: { color: isDark ? '#303030' : '#f0f0f0' },
      },
    });
  }, [isDark, area]);

  return <div ref={containerRef} style={{ height: '100%' }} />;
};
