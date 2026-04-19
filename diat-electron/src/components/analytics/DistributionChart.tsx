import { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';

interface DistributionChartProps {
  data: { bin: string; count: number }[];
  title?: string;
  type?: 'bar' | 'line' | 'area';
  color?: string;
  height?: number;
  showPercentile?: boolean;
  stats?: {
    mean?: number;
    median?: number;
    stddev?: number;
  };
}

export function DistributionChart({
  data,
  title,
  type = 'bar',
  color = '#3b82f6',
  height = 200,
  stats,
}: DistributionChartProps) {
  const option = useMemo(() => {
    if (data.length === 0) return {};
    
    const total = data.reduce((acc, d) => acc + d.count, 0);
    const categories = data.map(d => d.bin);
    const counts = data.map(d => d.count);
    const percentages = data.map(d => total > 0 ? (d.count / total) * 100 : 0);

    const seriesType = type === 'area' ? 'line' : type;
    
    return {
      tooltip: {
        trigger: 'axis',
        formatter: (params: { name: string; value: number; dataIndex: number }[]) => {
          const idx = params[0].dataIndex;
          return `${params[0].name}<br/>Count: ${counts[idx].toLocaleString()}<br/>Percentage: ${percentages[idx].toFixed(1)}%`;
        },
      },
      grid: { left: '3%', right: '4%', bottom: '15%', containLabel: true },
      xAxis: {
        type: 'category' as const,
        data: categories,
        axisLabel: { rotate: 45, fontSize: 10 },
      },
      yAxis: { type: 'value' as const },
      series: [{
        name: 'Count',
        type: seriesType,
        data: counts,
        itemStyle: { color },
        smooth: type === 'line' || type === 'area',
        areaStyle: type === 'area' ? { opacity: 0.3 } : undefined,
        barRadius: type === 'bar' ? [4, 4, 0, 0] : undefined,
      }],
    };
  }, [data, type, color]);

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        No data available
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {title && <h4 className="text-sm font-medium">{title}</h4>}
      <ReactECharts option={option} style={{ height }} opts={{ renderer: 'canvas' }} />
      {stats && (
        <div className="flex gap-4 text-xs text-muted-foreground justify-center">
          {stats.mean !== undefined && <span>Mean: {stats.mean.toFixed(2)}</span>}
          {stats.median !== undefined && <span>Median: {stats.median.toFixed(2)}</span>}
          {stats.stddev !== undefined && <span>Std Dev: {stats.stddev.toFixed(2)}</span>}
        </div>
      )}
    </div>
  );
}

interface FrequencyChartProps {
  data: { value: string; count: number; percentage: number }[];
  title?: string;
  color?: string;
  height?: number;
  maxItems?: number;
}

export function FrequencyChart({
  data,
  title,
  color = '#22c55e',
  height = 200,
  maxItems = 10,
}: FrequencyChartProps) {
  const option = useMemo(() => {
    if (data.length === 0) return {};
    
    const limitedData = data.slice(0, maxItems);
    const categories = limitedData.map(d => d.value);
    const counts = limitedData.map(d => d.count);
    const maxCount = Math.max(...counts, 1);

    return {
      tooltip: {
        trigger: 'item' as const,
        formatter: (params: { name: string; value: number }) => 
          `${params.name}<br/>Count: ${params.value.toLocaleString()}`,
      },
      grid: { left: '3%', right: '15%', bottom: '3%', containLabel: true },
      xAxis: { type: 'value' as const, max: maxCount },
      yAxis: { type: 'category' as const, data: categories, inverse: true },
      series: [{
        type: 'bar' as const,
        data: counts,
        itemStyle: { color, borderRadius: [0, 4, 4, 0] },
        label: { show: true, position: 'right', formatter: (params: { value: number }) => params.value.toLocaleString() },
      }],
    };
  }, [data, color, maxItems]);

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        No data available
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {title && <h4 className="text-sm font-medium">{title}</h4>}
      <ReactECharts option={option} style={{ height }} opts={{ renderer: 'canvas' }} />
      {data.length > maxItems && (
        <p className="text-xs text-muted-foreground text-center">
          Showing top {maxItems} of {data.length} values
        </p>
      )}
    </div>
  );
}
