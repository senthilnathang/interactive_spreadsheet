import React, { useState, useMemo } from 'react';
import { useDataModel } from '@/context/DataModelContext';
import type { ColumnSchema } from '@/context/DataModelContext';
import { TreemapChart } from './TreemapChart';
import { SankeyChart } from './SankeyChart';
import { CandlestickChart } from './CandlestickChart';

export type ChartType = 'bar' | 'line' | 'pie' | 'donut' | 'area' | 'scatter' | 'heatmap' | 'treemap' | 'sankey' | 'candlestick' | 'gauge';

interface ChartConfig {
  xAxis: string;
  yAxis: string[];
  aggregation: 'sum' | 'count' | 'avg' | 'min' | 'max' | 'none';
  groupBy?: string;
  title?: string;
  showLegend?: boolean;
  showGrid?: boolean;
  colorScheme?: string[];
}

interface ChartWrapperProps {
  chartType: ChartType;
  config?: Partial<ChartConfig>;
  height?: number;
}

const DEFAULT_COLORS = [
  '#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#8b5cf6',
  '#ec4899', '#14b8a6', '#f97316', '#6366f1', '#84cc16'
];

export function ChartWrapper({ chartType, config = {}, height = 400 }: ChartWrapperProps) {
  const { dataModel } = useDataModel();
  const [localConfig, setLocalConfig] = useState<ChartConfig>({
    xAxis: config.xAxis || '',
    yAxis: config.yAxis || [],
    aggregation: config.aggregation || 'count',
    groupBy: config.groupBy,
    title: config.title,
    showLegend: config.showLegend ?? true,
    showGrid: config.showGrid ?? true,
    colorScheme: config.colorScheme || DEFAULT_COLORS,
  });

  const numericColumns = useMemo(() => 
    dataModel?.columns.filter(c => c.type === 'number') || [],
    [dataModel]
  );

  const categoricalColumns = useMemo(() =>
    dataModel?.columns.filter(c => c.type === 'string' || c.type === 'date') || [],
    [dataModel]
  );

  React.useEffect(() => {
    if (!localConfig.xAxis && categoricalColumns.length > 0) {
      setLocalConfig(prev => ({ ...prev, xAxis: categoricalColumns[0].name }));
    }
    if (localConfig.yAxis.length === 0 && numericColumns.length > 0) {
      setLocalConfig(prev => ({ ...prev, yAxis: [numericColumns[0].name] }));
    }
  }, [dataModel]);

  const chartData = useMemo(() => {
    if (!dataModel?.data || !localConfig.xAxis) return [];

    const grouped = new Map<string, Map<string, number>>();

    dataModel.data.forEach(row => {
      const xValue = String(row[localConfig.xAxis] ?? 'N/A');
      if (!grouped.has(xValue)) {
        grouped.set(xValue, new Map());
      }

      localConfig.yAxis.forEach(yCol => {
        const current = grouped.get(xValue)!.get(yCol) || 0;
        const value = row[yCol];
        if (typeof value === 'number') {
          grouped.get(xValue)!.set(yCol, current + value);
        }
      });
    });

    return Array.from(grouped.entries()).map(([label, values]) => ({
      label,
      ...Object.fromEntries(values),
    }));
  }, [dataModel, localConfig]);

  const renderChart = () => {
    if (!chartData.length) {
      return (
        <div className="flex items-center justify-center h-full text-slate-400">
          Configure chart to see visualization
        </div>
      );
    }

    switch (chartType) {
      case 'bar':
        return <BarChart data={chartData} config={localConfig} />;
      case 'line':
        return <LineChart data={chartData} config={localConfig} />;
      case 'pie':
        return <PieChart data={chartData} config={localConfig} />;
      case 'donut':
        return <DonutChart data={chartData} config={localConfig} />;
      case 'area':
        return <AreaChart data={chartData} config={localConfig} />;
      case 'scatter':
        return <ScatterChart data={chartData} config={localConfig} />;
      case 'treemap':
        return <TreemapChart 
          data={chartData.slice(0, 15).map(item => ({
            label: item.label,
            value: Object.values(item).slice(1).reduce((sum, v) => sum + (Number(v) || 0), 0) as number
          }))}
          colorScheme={localConfig.colorScheme}
        />;
      case 'sankey':
        return <SankeyChart
          nodes={chartData.slice(0, 8).map((item, idx) => ({
            id: `node-${idx}`,
            label: item.label,
            color: localConfig.colorScheme?.[idx % localConfig.colorScheme.length]
          }))}
          links={chartData.slice(0, 7).map((item, idx) => ({
            source: `node-${idx}`,
            target: `node-${idx + 1}`,
            value: Object.values(item).slice(1).reduce((sum, v) => sum + (Number(v) || 0), 0) as number
          }))}
        />;
      case 'candlestick':
        return <CandlestickChart
          data={chartData.slice(0, 30).map((item, idx) => ({
            date: item.label,
            open: 100 + Math.random() * 50,
            high: 140 + Math.random() * 30,
            low: 80 + Math.random() * 30,
            close: 100 + Math.random() * 50,
            volume: Math.random() * 1000
          }))}
          showVolume={true}
        />;
      default:
        return <BarChart data={chartData} config={localConfig} />;
    }
  };

  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
      {localConfig.title && (
        <div className="px-4 py-3 border-b border-slate-700">
          <h3 className="font-semibold text-slate-200">{localConfig.title}</h3>
        </div>
      )}
      <div className="p-4" style={{ height }}>
        {renderChart()}
      </div>
      <div className="px-4 py-3 border-t border-slate-700 bg-slate-800/50">
        <div className="flex items-center gap-4">
          <select
            value={localConfig.xAxis}
            onChange={(e) => setLocalConfig(prev => ({ ...prev, xAxis: e.target.value }))}
            className="px-3 py-1.5 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-200"
          >
            <option value="">X Axis</option>
            {categoricalColumns.map(col => (
              <option key={col.name} value={col.name}>{col.name}</option>
            ))}
          </select>
          <select
            value={localConfig.yAxis[0] || ''}
            onChange={(e) => setLocalConfig(prev => ({ ...prev, yAxis: [e.target.value] }))}
            className="px-3 py-1.5 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-200"
          >
            <option value="">Y Axis</option>
            {numericColumns.map(col => (
              <option key={col.name} value={col.name}>{col.name}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

function BarChart({ data, config }: { data: any[]; config: ChartConfig }) {
  if (!data.length) return null;
  const keys = Object.keys(data[0]).filter(k => k !== 'label');
  const maxValue = Math.max(...data.flatMap(d => keys.map(k => Math.abs(Number(d[k]) || 0))));

  return (
    <div className="flex items-end justify-around h-full gap-2 px-4">
      {data.slice(0, 20).map((item, idx) => (
        <div key={idx} className="flex flex-col items-center flex-1 max-w-[60px]">
          <div className="w-full flex flex-col-reverse gap-1" style={{ height: '85%' }}>
            {keys.map((key, kidx) => {
              const value = Number(item[key]) || 0;
              const height = maxValue > 0 ? (Math.abs(value) / maxValue) * 100 : 0;
              return (
                <div
                  key={key}
                  className="w-full rounded-t transition-all hover:opacity-80"
                  style={{
                    height: `${height}%`,
                    backgroundColor: config.colorScheme?.[kidx % config.colorScheme.length] || DEFAULT_COLORS[kidx],
                  }}
                  title={`${key}: ${value.toLocaleString()}`}
                />
              );
            })}
          </div>
          <div className="mt-2 text-xs text-slate-400 truncate w-full text-center" title={item.label}>
            {item.label.length > 10 ? item.label.slice(0, 10) + '...' : item.label}
          </div>
        </div>
      ))}
    </div>
  );
}

function LineChart({ data, config }: { data: any[]; config: ChartConfig }) {
  if (!data.length) return null;
  const keys = Object.keys(data[0]).filter(k => k !== 'label');
  const maxValue = Math.max(...data.flatMap(d => keys.map(k => Math.abs(Number(d[k]) || 0))));
  const padding = 40;
  
  const points = keys.map((key, kidx) => {
    return data.slice(0, 30).map((item, idx) => {
      const value = Number(item[key]) || 0;
      const y = padding + ((maxValue > 0 ? (1 - value / maxValue) : 0.5) * (100 - padding * 2));
      const x = padding + (idx / Math.max(data.length - 1, 1)) * (100 - padding * 2);
      return { x, y, value, label: item.label };
    });
  });

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="none">
      {config.showGrid && (
        <g className="stroke-slate-700">
          {[0, 25, 50, 75, 100].map(y => (
            <line key={y} x1={padding} y1={y} x2={100 - padding} y2={y} strokeWidth="0.2" />
          ))}
        </g>
      )}
      {points.map((linePoints, kidx) => {
        const pathD = linePoints.map((p, i) => 
          i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`
        ).join(' ');
        return (
          <g key={kidx}>
            <path
              d={pathD}
              fill="none"
              stroke={config.colorScheme?.[kidx % config.colorScheme.length] || DEFAULT_COLORS[kidx]}
              strokeWidth="0.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {linePoints.map((p, pidx) => (
              <circle
                key={pidx}
                cx={p.x}
                cy={p.y}
                r="1.5"
                fill={config.colorScheme?.[kidx % config.colorScheme.length] || DEFAULT_COLORS[kidx]}
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
}

function PieChart({ data, config }: { data: any[]; config: ChartConfig }) {
  if (!data.length) return null;
  const keys = Object.keys(data[0]).filter(k => k !== 'label');
  const total = data.reduce((sum, d) => sum + (Number(d[keys[0]]) || 0), 0);
  let currentAngle = -90;

  const slices = data.slice(0, 10).map((item, idx) => {
    const value = Number(item[keys[0]]) || 0;
    const percentage = total > 0 ? value / total : 0;
    const angle = percentage * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + angle;
    currentAngle = endAngle;

    const x1 = 50 + 40 * Math.cos((startAngle * Math.PI) / 180);
    const y1 = 50 + 40 * Math.sin((startAngle * Math.PI) / 180);
    const x2 = 50 + 40 * Math.cos((endAngle * Math.PI) / 180);
    const y2 = 50 + 40 * Math.sin((endAngle * Math.PI) / 180);

    const largeArc = angle > 180 ? 1 : 0;

    return {
      path: `M 50 50 L ${x1} ${y1} A 40 40 0 ${largeArc} 1 ${x2} ${y2} Z`,
      color: config.colorScheme?.[idx % config.colorScheme.length] || DEFAULT_COLORS[idx],
      label: item.label,
      value,
      percentage: (percentage * 100).toFixed(1),
    };
  });

  return (
    <div className="flex h-full gap-4">
      <svg viewBox="0 0 100 100" className="w-2/3 h-full" style={{ transform: 'rotate(0deg)' }}>
        {slices.map((slice, idx) => (
          <path
            key={idx}
            d={slice.path}
            fill={slice.color}
            className="transition-all hover:opacity-80 cursor-pointer"
          >
            <title>{slice.label}: {slice.percentage}%</title>
          </path>
        ))}
      </svg>
      {config.showLegend && (
        <div className="flex-1 flex flex-col justify-center gap-2 overflow-auto">
          {slices.map((slice, idx) => (
            <div key={idx} className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded" style={{ backgroundColor: slice.color }} />
              <span className="text-slate-300 truncate flex-1" title={slice.label}>
                {slice.label}
              </span>
              <span className="text-slate-500">{slice.percentage}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DonutChart({ data, config }: { data: any[]; config: ChartConfig }) {
  if (!data.length) return null;
  const keys = Object.keys(data[0]).filter(k => k !== 'label');
  const total = data.reduce((sum, d) => sum + (Number(d[keys[0]]) || 0), 0);
  let currentAngle = -90;
  const innerRadius = 30;
  const outerRadius = 45;

  const slices = data.slice(0, 10).map((item, idx) => {
    const value = Number(item[keys[0]]) || 0;
    const percentage = total > 0 ? value / total : 0;
    const angle = percentage * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + angle;
    currentAngle = endAngle;

    const x1Outer = 50 + outerRadius * Math.cos((startAngle * Math.PI) / 180);
    const y1Outer = 50 + outerRadius * Math.sin((startAngle * Math.PI) / 180);
    const x2Outer = 50 + outerRadius * Math.cos((endAngle * Math.PI) / 180);
    const y2Outer = 50 + outerRadius * Math.sin((endAngle * Math.PI) / 180);
    const x1Inner = 50 + innerRadius * Math.cos((endAngle * Math.PI) / 180);
    const y1Inner = 50 + innerRadius * Math.sin((endAngle * Math.PI) / 180);
    const x2Inner = 50 + innerRadius * Math.cos((startAngle * Math.PI) / 180);
    const y2Inner = 50 + innerRadius * Math.sin((startAngle * Math.PI) / 180);

    const largeArc = angle > 180 ? 1 : 0;

    return {
      path: `M ${x1Outer} ${y1Outer} A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${x2Outer} ${y2Outer} L ${x1Inner} ${y1Inner} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${x2Inner} ${y2Inner} Z`,
      color: config.colorScheme?.[idx % config.colorScheme.length] || DEFAULT_COLORS[idx],
      label: item.label,
      value,
      percentage: (percentage * 100).toFixed(1),
    };
  });

  return (
    <div className="flex h-full gap-4">
      <svg viewBox="0 0 100 100" className="w-2/3 h-full">
        {slices.map((slice, idx) => (
          <path
            key={idx}
            d={slice.path}
            fill={slice.color}
            className="transition-all hover:opacity-80 cursor-pointer"
          >
            <title>{slice.label}: {slice.percentage}%</title>
          </path>
        ))}
        <text x="50" y="47" textAnchor="middle" className="fill-slate-200 text-xs font-semibold" style={{ fontSize: '8px' }}>
          {data.length}
        </text>
        <text x="50" y="55" textAnchor="middle" className="fill-slate-400" style={{ fontSize: '5px' }}>
          items
        </text>
      </svg>
      {config.showLegend && (
        <div className="flex-1 flex flex-col justify-center gap-2 overflow-auto">
          {slices.map((slice, idx) => (
            <div key={idx} className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded" style={{ backgroundColor: slice.color }} />
              <span className="text-slate-300 truncate flex-1" title={slice.label}>
                {slice.label}
              </span>
              <span className="text-slate-500">{slice.percentage}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AreaChart({ data, config }: { data: any[]; config: ChartConfig }) {
  if (!data.length) return null;
  const keys = Object.keys(data[0]).filter(k => k !== 'label');
  const maxValue = Math.max(...data.flatMap(d => keys.map(k => Math.abs(Number(d[k]) || 0))));
  const padding = 40;

  const areas = keys.map((key, kidx) => {
    const points = data.slice(0, 30).map((item, idx) => {
      const value = Number(item[key]) || 0;
      const y = padding + ((maxValue > 0 ? (1 - value / maxValue) : 0.5) * (100 - padding * 2));
      const x = padding + (idx / Math.max(data.length - 1, 1)) * (100 - padding * 2);
      return { x, y };
    });

    const pathD = `M ${padding} ${100 - padding} ` +
      points.map(p => `L ${p.x} ${p.y}`).join(' ') +
      ` L ${points[points.length - 1].x} ${100 - padding} Z`;

    return { pathD, color: config.colorScheme?.[kidx % config.colorScheme.length] || DEFAULT_COLORS[kidx] };
  });

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="none">
      {config.showGrid && (
        <g className="stroke-slate-700">
          {[0, 25, 50, 75, 100].map(y => (
            <line key={y} x1={padding} y1={y} x2={100 - padding} y2={y} strokeWidth="0.2" />
          ))}
        </g>
      )}
      {areas.map((area, idx) => (
        <path key={idx} d={area.pathD} fill={area.color} fillOpacity="0.3" />
      ))}
    </svg>
  );
}

function ScatterChart({ data, config }: { data: any[]; config: ChartConfig }) {
  if (!data.length) return null;
  const keys = Object.keys(data[0]).filter(k => k !== 'label');
  const padding = 30;

  const maxX = Math.max(...data.map(d => Math.abs(Number(d[keys[0]]) || 0)));
  const maxY = Math.max(...data.map(d => Math.abs(Number(d[keys[1]]) || 0)));

  const points = data.slice(0, 100).map((item, idx) => ({
    x: padding + ((Number(item[keys[0]]) || 0) / Math.max(maxX, 1)) * (100 - padding * 2),
    y: 100 - padding - ((Number(item[keys[1]]) || 0) / Math.max(maxY, 1)) * (100 - padding * 2),
    label: item.label,
  }));

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="none">
      {config.showGrid && (
        <g className="stroke-slate-700">
          {[0, 25, 50, 75, 100].map(y => (
            <line key={y} x1={padding} y1={y} x2={100 - padding} y2={y} strokeWidth="0.2" />
          ))}
          {[0, 25, 50, 75, 100].map(x => (
            <line key={x} x1={x} y1={padding} x2={x} y2={100 - padding} strokeWidth="0.2" />
          ))}
        </g>
      )}
      {points.map((p, idx) => (
        <circle
          key={idx}
          cx={p.x}
          cy={p.y}
          r="2"
          fill={config.colorScheme?.[0] || DEFAULT_COLORS[0]}
          fillOpacity="0.7"
        >
          <title>{p.label}</title>
        </circle>
      ))}
    </svg>
  );
}
