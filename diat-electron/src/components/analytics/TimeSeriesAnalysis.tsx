import React, { useState, useEffect, useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import {
  TrendingUp,
  TrendingDown,
  Activity,
  Calendar,
  Minus,
  RefreshCw,
} from 'lucide-react';
import { useAnalytics } from '@/hooks/useAnalytics';

interface TrendResult {
  slope: number;
  intercept: number;
  rSquared: number;
  trend: 'increasing' | 'decreasing' | 'stable';
  trendStrength: string;
}

function linearRegression(values: number[]): TrendResult {
  const n = values.length;
  if (n < 2) return { slope: 0, intercept: 0, rSquared: 0, trend: 'stable', trendStrength: 'N/A' };

  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumX2 += i * i;
    sumY2 += values[i] * values[i];
  }

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  const yMean = sumY / n;
  let ssTot = 0, ssRes = 0;
  for (let i = 0; i < n; i++) {
    const yPred = slope * i + intercept;
    ssTot += Math.pow(values[i] - yMean, 2);
    ssRes += Math.pow(values[i] - yPred, 2);
  }
  const rSquared = ssTot === 0 ? 0 : 1 - ssRes / ssTot;

  let trend: 'increasing' | 'decreasing' | 'stable' = 'stable';
  let trendStrength = 'Very weak';
  if (Math.abs(slope) < 0.001) {
    trend = 'stable';
    trendStrength = 'No trend';
  } else if (slope > 0) {
    trend = 'increasing';
    trendStrength = rSquared > 0.7 ? 'Very strong' : rSquared > 0.4 ? 'Moderate' : 'Weak';
  } else {
    trend = 'decreasing';
    trendStrength = rSquared > 0.7 ? 'Very strong' : rSquared > 0.4 ? 'Moderate' : 'Weak';
  }

  return { slope, intercept, rSquared, trend, trendStrength };
}

function simpleMovingAverage(values: number[], window: number): number[] {
  const result: number[] = [];
  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - window + 1);
    const slice = values.slice(start, i + 1);
    result.push(slice.reduce((a, b) => a + b, 0) / slice.length);
  }
  return result;
}

function exponentialMovingAverage(values: number[], window: number): number[] {
  const result: number[] = [];
  const k = 2 / (window + 1);
  let ema = values[0];
  result.push(ema);

  for (let i = 1; i < values.length; i++) {
    ema = values[i] * k + ema * (1 - k);
    result.push(ema);
  }
  return result;
}

function detectSeasonality(values: number[], period: number): { strength: number; peaks: number[] } {
  if (values.length < period * 2) return { strength: 0, peaks: [] };

  const autocorrelations: number[] = [];
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0);

  for (let lag = 1; lag <= Math.min(period * 2, values.length - 1); lag++) {
    let sum = 0;
    for (let i = 0; i < values.length - lag; i++) {
      sum += (values[i] - mean) * (values[i + lag] - mean);
    }
    autocorrelations.push(sum / variance);
  }

  const peakLag = autocorrelations.indexOf(Math.max(...autocorrelations)) + 1;
  const strength = Math.max(...autocorrelations);

  const peaks: number[] = [];
  for (let i = peakLag; i < values.length; i += period) {
    peaks.push(i);
  }

  return { strength: Math.max(0, strength), peaks };
}

export function TimeSeriesAnalysis() {
  const { rows, columnStats } = useAnalytics();
  const [selectedColumn, setSelectedColumn] = useState<string>('');
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);
  const [numericColumns, setNumericColumns] = useState<string[]>([]);
  const [maWindow, setMaWindow] = useState(5);
  const [showSMA, setShowSMA] = useState(true);
  const [showEMA, setShowEMA] = useState(false);
  const [trendResult, setTrendResult] = useState<TrendResult | null>(null);
  const [seasonality, setSeasonality] = useState<{ strength: number; peaks: number[] } | null>(null);

  useEffect(() => {
    const cols = Object.keys(columnStats).filter(col => columnStats[col].type === 'numeric');
    setNumericColumns(cols);
    if (cols.length > 0 && !selectedColumn) {
      setSelectedColumn(cols[0]);
      setSelectedColumns([cols[0]]);
    }
  }, [columnStats]);

  const getColumnData = (col: string): number[] => {
    return rows.map(r => {
      const v = r[col];
      return v === null || v === undefined || v === '' ? NaN : Number(v);
    }).filter(v => !isNaN(v));
  };

  const chartOption = useMemo(() => {
    if (selectedColumns.length === 0) return {};

    const colors = ['#3b82f6', '#22c55e', '#f97316', '#a855f7'];
    const series: object[] = [];

    selectedColumns.forEach((col, i) => {
      const values = getColumnData(col);
      series.push({
        name: col,
        type: 'line',
        data: values,
        smooth: true,
        itemStyle: { color: colors[i % colors.length] },
        areaStyle: { opacity: 0.1 },
      });

      if (showSMA && values.length > maWindow) {
        const sma = simpleMovingAverage(values, maWindow);
        series.push({
          name: `${col} SMA(${maWindow})`,
          type: 'line',
          data: sma,
          smooth: true,
          lineStyle: { type: 'dashed', width: 2 },
          itemStyle: { color: colors[i % colors.length] },
        });
      }

      if (showEMA && values.length > 2) {
        const ema = exponentialMovingAverage(values, maWindow);
        series.push({
          name: `${col} EMA(${maWindow})`,
          type: 'line',
          data: ema,
          smooth: true,
          lineStyle: { type: 'dotted', width: 2 },
          itemStyle: { color: colors[i % colors.length] },
        });
      }

      if (trendResult && selectedColumns.includes(col)) {
        const trendLine = values.map((_, i) => trendResult.slope * i + trendResult.intercept);
        series.push({
          name: 'Trend Line',
          type: 'line',
          data: trendLine,
          lineStyle: { color: '#ef4444', width: 2, type: 'solid' },
          symbol: 'none',
        });
      }
    });

    if (seasonality && seasonality.peaks.length > 0) {
      series.push({
        name: 'Seasonal Peaks',
        type: 'scatter',
        data: seasonality.peaks.map(i => [i, getColumnData(selectedColumns[0])[i]]),
        symbolSize: 12,
        itemStyle: { color: '#dc2626' },
        markLine: { silent: true },
      });
    }

    return {
      tooltip: { trigger: 'axis' },
      legend: { data: series.map((s: any) => s.name).filter(Boolean), top: 30 },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: { type: 'category', boundaryGap: false, data: rows.map((_, i) => i + 1) },
      yAxis: { type: 'value' },
      series,
      dataZoom: [{ type: 'inside', start: 0, end: 100 }, { type: 'slider', start: 0, end: 100 }],
    };
  }, [selectedColumns, rows, showSMA, showEMA, maWindow, trendResult, seasonality]);

  const analyzeTrends = () => {
    if (selectedColumns.length === 0) return;
    const values = getColumnData(selectedColumns[0]);
    setTrendResult(linearRegression(values));

    const period = Math.max(3, Math.floor(Math.sqrt(values.length)));
    setSeasonality(detectSeasonality(values, period));
  };

  useEffect(() => {
    if (selectedColumn) {
      setSelectedColumns([selectedColumn]);
    }
  }, [selectedColumn]);

  const TrendIcon = () => {
    if (!trendResult) return <Minus className="w-5 h-5 text-gray-400" />;
    if (trendResult.trend === 'increasing') return <TrendingUp className="w-5 h-5 text-green-500" />;
    if (trendResult.trend === 'decreasing') return <TrendingDown className="w-5 h-5 text-red-500" />;
    return <Minus className="w-5 h-5 text-gray-400" />;
  };

  if (numericColumns.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
        <Activity className="w-12 h-12 mb-4 opacity-50" />
        <p className="text-lg font-medium">No Numeric Data Available</p>
        <p className="text-sm">Load a file with numeric columns for time series analysis.</p>
      </div>
    );
  }

  return (
    <div className="flex h-full">
      <div className="w-72 border-r bg-card p-4 overflow-auto">
        <h2 className="text-lg font-semibold mb-4">Time Series Analysis</h2>

        <div className="mb-4">
          <label className="text-sm font-medium mb-2 block">Select Column</label>
          <select
            value={selectedColumn}
            onChange={(e) => setSelectedColumn(e.target.value)}
            className="w-full p-2 border rounded-lg bg-background"
          >
            {numericColumns.map(col => (
              <option key={col} value={col}>{col}</option>
            ))}
          </select>
        </div>

        <div className="space-y-3 mb-4">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showSMA}
              onChange={(e) => setShowSMA(e.target.checked)}
              className="rounded"
            />
            <span className="text-sm">Simple Moving Average (SMA)</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showEMA}
              onChange={(e) => setShowEMA(e.target.checked)}
              className="rounded"
            />
            <span className="text-sm">Exponential Moving Average (EMA)</span>
          </label>
        </div>

        <div className="mb-4">
          <label className="text-sm font-medium mb-2 block">MA Window Size: {maWindow}</label>
          <input
            type="range"
            min="2"
            max="20"
            value={maWindow}
            onChange={(e) => setMaWindow(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <button
          onClick={analyzeTrends}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
        >
          <RefreshCw className="w-4 h-4" />
          Analyze Trends
        </button>

        {trendResult && (
          <div className="mt-4 p-4 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <TrendIcon />
              <span className="font-medium capitalize">{trendResult.trend}</span>
            </div>
            <div className="space-y-1 text-sm">
              <p>Slope: {trendResult.slope.toFixed(4)}</p>
              <p>R-Squared: {trendResult.rSquared.toFixed(4)}</p>
              <p>Strength: {trendResult.trendStrength}</p>
            </div>
          </div>
        )}

        {seasonality && seasonality.strength > 0 && (
          <div className="mt-4 p-4 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-4 h-4" />
              <span className="font-medium">Seasonality Detected</span>
            </div>
            <p className="text-sm">Strength: {(seasonality.strength * 100).toFixed(1)}%</p>
            <p className="text-sm">Peaks found: {seasonality.peaks.length}</p>
          </div>
        )}
      </div>

      <div className="flex-1 p-6 overflow-auto">
        <div className="bg-card border rounded-lg p-4">
          <h3 className="text-lg font-semibold mb-4">Time Series Chart</h3>
          {chartOption.series ? (
            <ReactECharts option={chartOption} style={{ height: 500 }} opts={{ renderer: 'canvas' }} />
          ) : (
            <div className="h-500 flex items-center justify-center text-muted-foreground">
              Select a column to visualize time series data
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
