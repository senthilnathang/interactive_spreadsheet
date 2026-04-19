import React, { useState, useEffect, useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Filter,
  RefreshCw,
  Scissors,
} from 'lucide-react';
import { useAnalytics } from '@/hooks/useAnalytics';
import {
  detectOutliersIQR,
  detectOutliersZScore,
  quartiles,
  mean,
  stddev,
  zScore,
} from '@/lib/statisticalTests';

type DetectionMethod = 'iqr' | 'zscore' | 'both';

interface OutlierInfo {
  index: number;
  value: number;
  method: DetectionMethod;
  zScore: number;
  isOutlier: boolean;
}

export function OutlierDetection() {
  const { rows, columnStats } = useAnalytics();
  const [selectedColumn, setSelectedColumn] = useState<string>('');
  const [numericColumns, setNumericColumns] = useState<string[]>([]);
  const [method, setMethod] = useState<DetectionMethod>('both');
  const [zThreshold, setZThreshold] = useState(3);
  const [outliers, setOutliers] = useState<OutlierInfo[]>([]);
  const [showOutliers, setShowOutliers] = useState(true);

  useEffect(() => {
    const cols = Object.keys(columnStats).filter(col => columnStats[col].type === 'numeric');
    setNumericColumns(cols);
    if (cols.length > 0 && !selectedColumn) {
      setSelectedColumn(cols[0]);
    }
  }, [columnStats, selectedColumn]);

  const getColumnData = (): { values: number[]; indices: number[] } => {
    const values: number[] = [];
    const indices: number[] = [];
    rows.forEach((r, i) => {
      const v = r[selectedColumn];
      if (v !== null && v !== undefined && v !== '') {
        const num = Number(v);
        if (!isNaN(num)) {
          values.push(num);
          indices.push(i);
        }
      }
    });
    return { values, indices };
  };

  const detectOutliers = () => {
    if (!selectedColumn) return;
    const { values, indices } = getColumnData();

    const avg = mean(values);
    const std = stddev(values);
    const q = quartiles(values);

    const iqrResult = detectOutliersIQR(values);
    const zResult = detectOutliersZScore(values, zThreshold);

    const outlierMap = new Map<number, OutlierInfo>();

    iqrResult.outliers.forEach((val, i) => {
      const idx = values.indexOf(val, i);
      if (idx !== -1) {
        outlierMap.set(idx, {
          index: indices[idx],
          value: val,
          method: 'iqr',
          zScore: zScore(val, avg, std),
          isOutlier: true,
        });
      }
    });

    zResult.outliers.forEach(({ value, zScore: z }) => {
      const idx = values.findIndex(v => v === value);
      if (idx !== -1) {
        if (outlierMap.has(idx)) {
          outlierMap.get(idx)!.method = 'both';
        } else {
          outlierMap.set(idx, {
            index: indices[idx],
            value,
            method: 'zscore',
            zScore: z,
            isOutlier: true,
          });
        }
      }
    });

    const result: OutlierInfo[] = values.map((val, idx) => {
      const existing = outlierMap.get(idx);
      return existing || {
        index: indices[idx],
        value: val,
        method: 'iqr',
        zScore: zScore(val, avg, std),
        isOutlier: false,
      };
    });

    setOutliers(result);
  };

  useEffect(() => {
    if (selectedColumn && rows.length > 0) {
      detectOutliers();
    }
  }, [selectedColumn, zThreshold]);

  const chartOption = useMemo(() => {
    if (outliers.length === 0) return {};

    const q = quartiles(outliers.map(o => o.value));
    const outlierData = outliers.filter(o => {
      if (method === 'iqr') return o.method === 'iqr' || o.method === 'both';
      if (method === 'zscore') return o.method === 'zscore' || o.method === 'both';
      return o.isOutlier;
    });

    const normalData = outliers.filter(o => !o.isOutlier);
    const displayOutliers = showOutliers ? outlierData : [];

    return {
      tooltip: {
        trigger: 'item',
        formatter: (params: any) => {
          if (params.seriesName === 'Outliers') {
            return `Row ${params.data[2]}<br/>Value: ${params.data[0]}<br/>Z-Score: ${params.data[1].toFixed(2)}`;
          }
          return `Row ${params.data[2]}<br/>Value: ${params.data[0]}`;
        },
      },
      legend: {
        data: ['Normal', 'Outliers', 'Boxplot'],
      },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: { type: 'value', name: 'Index' },
      yAxis: { type: 'value', name: selectedColumn },
      series: [
        {
          name: 'Normal',
          type: 'scatter',
          data: normalData.map(o => [o.index, o.value, o.index]),
          symbolSize: 6,
          itemStyle: { color: '#3b82f6', opacity: 0.5 },
        },
        {
          name: 'Outliers',
          type: 'scatter',
          data: displayOutliers.map(o => [o.index, o.value, o.index, o.zScore]),
          symbolSize: 12,
          itemStyle: { color: o => o.data[3] > 0 ? '#dc2626' : '#f97316' },
        },
        {
          name: 'Boxplot',
          type: 'boxplot',
          data: [[
            q.q1 - 1.5 * q.iqr,
            q.q1,
            q.q2,
            q.q3,
            q.q3 + 1.5 * q.iqr,
          ]],
          itemStyle: { color: '#22c55e', borderColor: '#16a34a' },
        },
      ],
    };
  }, [outliers, method, showOutliers, selectedColumn]);

  const histogramOption = useMemo(() => {
    if (outliers.length === 0) return {};

    const values = outliers.map(o => o.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const binCount = Math.min(30, Math.ceil(Math.sqrt(values.length)));
    const binWidth = (max - min) / binCount;

    const bins: number[] = new Array(binCount).fill(0);
    const outlierBins: number[] = new Array(binCount).fill(0);

    outliers.forEach(o => {
      const binIdx = Math.min(Math.floor((o.value - min) / binWidth), binCount - 1);
      bins[binIdx]++;
      if (o.isOutlier) outlierBins[binIdx]++;
    });

    const labels = Array.from({ length: binCount }, (_, i) => {
      const start = min + i * binWidth;
      return `${start.toFixed(1)}`;
    });

    return {
      tooltip: { trigger: 'axis' },
      legend: { data: ['Total', 'Outliers'] },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: { type: 'category', data: labels, axisLabel: { rotate: 45 } },
      yAxis: { type: 'value' },
      series: [
        {
          name: 'Total',
          type: 'bar',
          data: bins,
          itemStyle: { color: '#3b82f6' },
        },
        {
          name: 'Outliers',
          type: 'bar',
          data: outlierBins.map((v, i) => v > 0 ? bins[i] : 0),
          itemStyle: { color: '#dc2626' },
        },
      ],
    };
  }, [outliers]);

  const q = quartiles(outliers.filter(o => o.isOutlier).map(o => o.value) || [0, 0, 0]);
  const stats = {
    total: outliers.length,
    outlierCount: outliers.filter(o => o.isOutlier).length,
    outlierPercent: outliers.length > 0 ? (outliers.filter(o => o.isOutlier).length / outliers.length * 100).toFixed(1) : '0',
  };

  if (numericColumns.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
        <AlertTriangle className="w-12 h-12 mb-4 opacity-50" />
        <p className="text-lg font-medium">No Numeric Data Available</p>
        <p className="text-sm">Load a file with numeric columns for outlier detection.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="border-b bg-card p-4">
        <div className="flex items-center gap-6">
          <div className="w-64">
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

          <div>
            <label className="text-sm font-medium mb-2 block">Detection Method</label>
            <div className="flex gap-2">
              {(['iqr', 'zscore', 'both'] as const).map(m => (
                <button
                  key={m}
                  onClick={() => setMethod(m)}
                  className={`px-3 py-1.5 rounded-lg text-sm ${
                    method === m ? 'bg-primary text-primary-foreground' : 'bg-muted'
                  }`}
                >
                  {m === 'iqr' ? 'IQR' : m === 'zscore' ? 'Z-Score' : 'Both'}
                </button>
              ))}
            </div>
          </div>

          <div className="w-40">
            <label className="text-sm font-medium mb-2 block">Z-Threshold: {zThreshold}</label>
            <input
              type="range"
              min="1"
              max="5"
              step="0.5"
              value={zThreshold}
              onChange={(e) => setZThreshold(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <button
            onClick={detectOutliers}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
          >
            <RefreshCw className="w-4 h-4" />
            Re-detect
          </button>
        </div>
      </div>

      <div className="flex-1 p-4 overflow-auto">
        <div className="grid grid-cols-4 gap-4 mb-4">
          <div className="bg-card border rounded-lg p-4">
            <p className="text-sm text-muted-foreground">Total Points</p>
            <p className="text-2xl font-bold">{stats.total.toLocaleString()}</p>
          </div>
          <div className="bg-card border rounded-lg p-4">
            <p className="text-sm text-muted-foreground">Outliers Found</p>
            <p className="text-2xl font-bold text-red-500">{stats.outlierCount.toLocaleString()}</p>
          </div>
          <div className="bg-card border rounded-lg p-4">
            <p className="text-sm text-muted-foreground">Outlier %</p>
            <p className="text-2xl font-bold">{stats.outlierPercent}%</p>
          </div>
          <div className="bg-card border rounded-lg p-4">
            <p className="text-sm text-muted-foreground">Actions</p>
            <button
              onClick={() => setShowOutliers(!showOutliers)}
              className="flex items-center gap-2 text-sm text-primary"
            >
              {showOutliers ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {showOutliers ? 'Hide' : 'Show'} Outliers
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-card border rounded-lg p-4">
            <h3 className="text-lg font-semibold mb-4">Scatter Plot with Outliers</h3>
            {chartOption.series ? (
              <ReactECharts option={chartOption} style={{ height: 400 }} opts={{ renderer: 'canvas' }} />
            ) : (
              <div className="h-400 flex items-center justify-center text-muted-foreground">
                Select a column to visualize
              </div>
            )}
          </div>

          <div className="bg-card border rounded-lg p-4">
            <h3 className="text-lg font-semibold mb-4">Distribution Histogram</h3>
            {histogramOption.series ? (
              <ReactECharts option={histogramOption} style={{ height: 400 }} opts={{ renderer: 'canvas' }} />
            ) : (
              <div className="h-400 flex items-center justify-center text-muted-foreground">
                No data to display
              </div>
            )}
          </div>
        </div>

        {outliers.filter(o => o.isOutlier).length > 0 && (
          <div className="mt-4 bg-card border rounded-lg p-4">
            <h3 className="text-lg font-semibold mb-4">Outlier Details</h3>
            <div className="overflow-auto max-h-64">
              <table className="w-full text-sm">
                <thead className="bg-muted">
                  <tr>
                    <th className="px-4 py-2 text-left">Row #</th>
                    <th className="px-4 py-2 text-left">Value</th>
                    <th className="px-4 py-2 text-left">Z-Score</th>
                    <th className="px-4 py-2 text-left">Method</th>
                  </tr>
                </thead>
                <tbody>
                  {outliers.filter(o => o.isOutlier).slice(0, 50).map((o, i) => (
                    <tr key={i} className="border-b">
                      <td className="px-4 py-2">{o.index + 1}</td>
                      <td className="px-4 py-2 font-mono">{o.value.toFixed(4)}</td>
                      <td className="px-4 py-2 font-mono">{o.zScore.toFixed(2)}</td>
                      <td className="px-4 py-2">
                        <span className={`px-2 py-0.5 rounded text-xs ${
                          o.method === 'both' ? 'bg-red-100 text-red-800' :
                          o.method === 'iqr' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-orange-100 text-orange-800'
                        }`}>
                          {o.method.toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {outliers.filter(o => o.isOutlier).length > 50 && (
                <p className="text-center text-muted-foreground py-2">
                  Showing 50 of {outliers.filter(o => o.isOutlier).length} outliers
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
