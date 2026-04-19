import { useState, useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import {
  Hash,
  Type,
  Calendar,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  Activity,
  Download,
  Maximize2,
} from 'lucide-react';
import { useAnalytics } from '@/hooks/useAnalytics';
import type { ColumnStats } from '@/types/analytics.types';

type DataType = 'numeric' | 'text' | 'date' | 'boolean' | 'mixed' | 'empty';

const typeIcons: Record<DataType, React.ReactNode> = {
  numeric: <Hash className="w-4 h-4" />,
  text: <Type className="w-4 h-4" />,
  date: <Calendar className="w-4 h-4" />,
  boolean: <CheckCircle className="w-4 h-4" />,
  mixed: <AlertTriangle className="w-4 h-4" />,
  empty: <AlertTriangle className="w-4 h-4" />,
};

const typeColors: Record<DataType, string> = {
  numeric: '#3b82f6',
  text: '#22c55e',
  date: '#a855f7',
  boolean: '#14b8a6',
  mixed: '#eab308',
  empty: '#6b7280',
};

interface NumericColumnProps {
  stats: ColumnStats & { type: 'numeric'; histogram?: { bin: string; count: number }[] };
  columnName: string;
}

function NumericColumnPanel({ stats, columnName }: NumericColumnProps) {
  const histogramOption = useMemo(() => ({
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'category', data: stats.histogram?.map(h => h.bin) || [], axisLabel: { rotate: 30, fontSize: 10 } },
    yAxis: { type: 'value', name: 'Count' },
    series: [{
      type: 'bar',
      data: stats.histogram?.map(h => h.count) || [],
      itemStyle: { color: '#3b82f6', borderRadius: [4, 4, 0, 0] },
      barWidth: '80%',
    }],
  }), [stats.histogram]);

  const boxPlotOption = useMemo(() => ({
    tooltip: { trigger: 'item' },
    xAxis: { type: 'category' as const, data: [columnName] },
    yAxis: { type: 'value' as const },
    series: [{
      type: 'boxplot' as const,
      data: [[stats.p5, stats.p25, stats.p50, stats.p75, stats.p95]],
      itemStyle: { color: '#3b82f6', borderColor: '#1d4ed8' },
    }],
  }), [stats, columnName]);

  const statsList = [
    { label: 'Mean', value: stats.mean.toFixed(4) },
    { label: 'Median', value: stats.median.toFixed(4) },
    { label: 'Std Dev', value: stats.stddev.toFixed(4) },
    { label: 'Variance', value: stats.variance.toFixed(4) },
    { label: 'Min', value: stats.min.toFixed(4) },
    { label: 'Max', value: stats.max.toFixed(4) },
    { label: 'Range', value: (stats.max - stats.min).toFixed(4) },
    { label: 'Skewness', value: stats.skewness.toFixed(4) },
    { label: 'Kurtosis', value: stats.kurtosis.toFixed(4) },
    { label: 'Outliers', value: stats.outlierCount, highlight: stats.outlierCount > 0 },
  ];

  const percentiles = [
    { label: 'P5', value: stats.p5 },
    { label: 'P25 (Q1)', value: stats.p25 },
    { label: 'P50 (Median)', value: stats.p50 },
    { label: 'P75 (Q3)', value: stats.p75 },
    { label: 'P95', value: stats.p95 },
    { label: 'IQR', value: stats.iqr },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-5 gap-3">
        {statsList.map(s => (
          <div key={s.label} className={`p-3 rounded-lg ${s.highlight ? 'bg-orange-500/10 border border-orange-500/30' : 'bg-muted/50'}`}>
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className={`text-lg font-semibold ${s.highlight ? 'text-orange-500' : ''}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div>
          <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
            <TrendingUp className="w-4 h-4" /> Distribution Histogram
          </h4>
          <ReactECharts option={histogramOption} style={{ height: 250 }} opts={{ renderer: 'canvas' }} />
        </div>
        <div>
          <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
            <Activity className="w-4 h-4" /> Box Plot (Quartiles)
          </h4>
          <ReactECharts option={boxPlotOption} style={{ height: 250 }} opts={{ renderer: 'canvas' }} />
        </div>
      </div>

      <div>
        <h4 className="text-sm font-medium mb-3">Percentiles</h4>
        <div className="grid grid-cols-6 gap-3">
          {percentiles.map(p => (
            <div key={p.label} className="p-2 bg-muted/50 rounded text-center">
              <p className="text-xs text-muted-foreground">{p.label}</p>
              <p className="font-medium">{p.value.toFixed(4)}</p>
            </div>
          ))}
        </div>
      </div>

      {stats.mode && stats.mode.length > 0 && (
        <div className="p-3 bg-muted/50 rounded-lg">
          <p className="text-sm font-medium">Mode</p>
          <p className="text-lg">{stats.mode.join(', ')}</p>
        </div>
      )}
    </div>
  );
}

function TextColumnPanel({ stats }: { stats: ColumnStats & { type: 'text' } }) {
  const topValues = stats.topValues || [];
  
  const barOption = useMemo(() => ({
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'value' as const },
    yAxis: { type: 'category' as const, data: topValues.slice(0, 10).map(v => v.value), axisLabel: { fontSize: 10, width: 100, overflow: 'truncate' } },
    series: [{
      type: 'bar' as const,
      data: topValues.slice(0, 10).map(v => v.count),
      itemStyle: { color: '#22c55e', borderRadius: [0, 4, 4, 0] },
    }],
  }), [topValues]);

  const statsList = [
    { label: 'Unique Values', value: stats.uniqueCount },
    { label: 'Unique %', value: `${stats.uniquePercentage.toFixed(1)}%` },
    { label: 'Avg Length', value: stats.avgStringLength.toFixed(1) },
    { label: 'Min Length', value: stats.minStringLength },
    { label: 'Max Length', value: stats.maxStringLength },
    { label: 'Empty Strings', value: stats.emptyStringCount || 0, highlight: (stats.emptyStringCount || 0) > 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-6 gap-3">
        {statsList.map(s => (
          <div key={s.label} className={`p-3 rounded-lg ${s.highlight ? 'bg-orange-500/10 border border-orange-500/30' : 'bg-muted/50'}`}>
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className={`text-lg font-semibold ${s.highlight ? 'text-orange-500' : ''}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {topValues.length > 0 && (
        <div>
          <h4 className="text-sm font-medium mb-3">Top 10 Most Frequent Values</h4>
          <ReactECharts option={barOption} style={{ height: 300 }} opts={{ renderer: 'canvas' }} />
        </div>
      )}
    </div>
  );
}

function DateColumnPanel({ stats }: { stats: ColumnStats & { type: 'date' } }) {
  const formatDate = (date: Date | null) => {
    if (!date) return 'N/A';
    return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
  };

  const yearData = useMemo(() => Object.entries(stats.yearDistribution || {}).map(([y, c]) => ({ year: y, count: c })), [stats.yearDistribution]);
  const monthData = useMemo(() => Object.entries(stats.monthDistribution || {}).map(([m, c]) => ({ month: m, count: c })), [stats.monthDistribution]);
  const dayData = useMemo(() => {
    const order = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return order.map(d => ({ day: d, count: stats.dayOfWeekDistribution?.[d] || 0 }));
  }, [stats.dayOfWeekDistribution]);

  const yearOption = useMemo(() => ({
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'category' as const, data: yearData.map(d => d.year) },
    yAxis: { type: 'value' as const },
    series: [{ type: 'bar' as const, data: yearData.map(d => d.count), itemStyle: { color: '#a855f7', borderRadius: [4, 4, 0, 0] } }],
  }), [yearData]);

  const monthOption = useMemo(() => ({
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '10%', containLabel: true },
    xAxis: { type: 'category' as const, data: monthData.map(d => d.month), axisLabel: { rotate: 45, fontSize: 10 } },
    yAxis: { type: 'value' as const },
    series: [{ type: 'bar' as const, data: monthData.map(d => d.count), itemStyle: { color: '#7c3aed', borderRadius: [4, 4, 0, 0] } }],
  }), [monthData]);

  const dayOption = useMemo(() => ({
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'category' as const, data: dayData.map(d => d.day) },
    yAxis: { type: 'value' as const },
    series: [{ type: 'bar' as const, data: dayData.map(d => d.count), itemStyle: { color: '#8b5cf6', borderRadius: [4, 4, 0, 0] } }],
  }), [dayData]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-3">
        <div className="p-3 bg-muted/50 rounded-lg">
          <p className="text-xs text-muted-foreground">Min Date</p>
          <p className="text-sm font-medium">{formatDate(stats.minDate)}</p>
        </div>
        <div className="p-3 bg-muted/50 rounded-lg">
          <p className="text-xs text-muted-foreground">Max Date</p>
          <p className="text-sm font-medium">{formatDate(stats.maxDate)}</p>
        </div>
        <div className="p-3 bg-muted/50 rounded-lg">
          <p className="text-xs text-muted-foreground">Date Range</p>
          <p className="text-lg font-semibold">{stats.dateRangeDays} days</p>
        </div>
        <div className="p-3 bg-muted/50 rounded-lg">
          <p className="text-xs text-muted-foreground">Date Gaps</p>
          <p className="text-lg font-semibold text-orange-500">{stats.gapCount}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <h4 className="text-sm font-medium mb-2">Records by Year</h4>
          <ReactECharts option={yearOption} style={{ height: 200 }} opts={{ renderer: 'canvas' }} />
        </div>
        <div>
          <h4 className="text-sm font-medium mb-2">Records by Month</h4>
          <ReactECharts option={monthOption} style={{ height: 200 }} opts={{ renderer: 'canvas' }} />
        </div>
        <div>
          <h4 className="text-sm font-medium mb-2">Records by Day</h4>
          <ReactECharts option={dayOption} style={{ height: 200 }} opts={{ renderer: 'canvas' }} />
        </div>
      </div>
    </div>
  );
}

export function ColumnAnalytics() {
  const { columns, columnStats, columnTypes } = useAnalytics();
  const [selectedColumn, setSelectedColumn] = useState<string | null>(null);
  const [showFullscreen, setShowFullscreen] = useState(false);

  if (columns.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        Load a file to view column analytics
      </div>
    );
  }

  const activeColumn = selectedColumn || columns[0];
  const activeStats = columnStats[activeColumn];
  const activeType = columnTypes[activeColumn] as DataType;
  const activeColor = typeColors[activeType] || '#6b7280';

  const content = activeStats ? (
    <div>
      {activeType === 'numeric' && <NumericColumnPanel stats={activeStats as ColumnStats & { type: 'numeric'; histogram?: { bin: string; count: number }[] }} columnName={activeColumn} />}
      {activeType === 'text' && <TextColumnPanel stats={activeStats as ColumnStats & { type: 'text' }} />}
      {activeType === 'date' && <DateColumnPanel stats={activeStats as ColumnStats & { type: 'date' }} />}
    </div>
  ) : null;

  const ColumnPanel = () => (
    <>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg" style={{ backgroundColor: `${activeColor}20` }}>
            {typeIcons[activeType]}
          </div>
          <div>
            <h2 className="text-xl font-semibold">{activeStats?.column}</h2>
            <p className="text-sm text-muted-foreground capitalize">{activeType} Column</p>
          </div>
        </div>
        <div className="flex gap-4 text-sm">
          <span className="text-muted-foreground">Count: <span className="font-medium">{activeStats?.count || 0}</span></span>
          <span className="text-muted-foreground">Null: <span className="font-medium">{activeStats?.nullCount || 0}</span></span>
          <span className="text-muted-foreground">Unique: <span className="font-medium">{activeStats?.uniqueCount || 0}</span></span>
          <button onClick={() => setShowFullscreen(true)} className="p-1 hover:bg-muted rounded" title="Fullscreen">
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>
      {content}
    </>
  );

  if (showFullscreen) {
    return (
      <div className="fixed inset-0 z-50 bg-background p-6 overflow-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Fullscreen: {activeColumn}</h2>
          <button onClick={() => setShowFullscreen(false)} className="p-2 hover:bg-muted rounded">Close</button>
        </div>
        <ColumnPanel />
      </div>
    );
  }

  return (
    <div className="flex h-full">
      <div className="w-64 border-r bg-card overflow-y-auto">
        <div className="p-3 border-b">
          <h3 className="font-semibold text-sm">Columns ({columns.length})</h3>
        </div>
        <div className="py-2">
          {columns.map((col) => {
            const type = (columnTypes[col] || 'text') as DataType;
            return (
              <button
                key={col}
                onClick={() => setSelectedColumn(col)}
                className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-muted transition-colors ${activeColumn === col ? 'bg-primary/10' : ''}`}
              >
                <span style={{ color: typeColors[type] }}>{typeIcons[type]}</span>
                <span className="truncate flex-1">{col}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex-1 overflow-auto p-6">
        <ColumnPanel />
      </div>
    </div>
  );
}
