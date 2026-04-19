import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import {
  FileText,
  Columns,
  Hash,
  Type,
  Calendar,
  CheckCircle,
  AlertTriangle,
  Copy,
  Database,
  BarChart3,
} from 'lucide-react';
import { useAnalytics } from '@/hooks/useAnalytics';
import { useFileStore } from '@/store/fileStore';
import { useDataModel } from '@/context/DataModelContext';

const COLORS = {
  numeric: '#3b82f6',
  text: '#22c55e',
  date: '#a855f7',
  boolean: '#14b8a6',
  mixed: '#eab308',
  empty: '#6b7280',
};

function StatCard({ title, value, subtitle, icon, color = '#3b82f6' }: { title: string; value: string | number; subtitle?: string; icon: React.ReactNode; color?: string }) {
  return (
    <div className="bg-card border rounded-lg p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
          {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
        </div>
        <div className="p-2 rounded-lg" style={{ backgroundColor: `${color}20`, color }}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="p-6 space-y-6 animate-pulse">
      <div className="grid grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-card border rounded-lg p-4 h-24" />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-6">
        <div className="bg-card border rounded-lg p-4 h-80" />
        <div className="bg-card border rounded-lg p-4 h-80 col-span-2" />
      </div>
    </div>
  );
}

export function SummaryStats() {
  const { summaryStats, qualityReport } = useAnalytics();
  const { currentFile } = useFileStore();
  const { dataModel } = useDataModel();

  const pieOption = useMemo(() => {
    if (!summaryStats) return {};
    const { columnTypes } = summaryStats;
    const data = [
      { name: 'Numeric', value: columnTypes.numeric, itemStyle: { color: COLORS.numeric } },
      { name: 'Text', value: columnTypes.text, itemStyle: { color: COLORS.text } },
      { name: 'Date', value: columnTypes.date, itemStyle: { color: COLORS.date } },
      { name: 'Boolean', value: columnTypes.boolean, itemStyle: { color: COLORS.boolean } },
      { name: 'Mixed', value: columnTypes.mixed, itemStyle: { color: COLORS.mixed } },
    ].filter(d => d.value > 0);

    return {
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: { orient: 'vertical', right: '5%', top: 'center' },
      series: [{
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['35%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: { borderRadius: 10, borderColor: '#fff', borderWidth: 2 },
        label: { show: false },
        emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold' } },
        labelLine: { show: false },
        data,
      }],
    };
  }, [summaryStats]);

  const nullBarOption = useMemo(() => {
    if (!qualityReport) return {};
    const data = qualityReport.missingDataReport
      .filter(r => r.missingCount > 0)
      .sort((a, b) => b.missingPercentage - a.missingPercentage)
      .slice(0, 10);

    return {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%' } },
      yAxis: { type: 'category', data: data.map(d => d.column.length > 15 ? d.column.slice(0, 15) + '...' : d.column), axisLabel: { fontSize: 10 } },
      series: [{
        type: 'bar',
        data: data.map(d => ({
          value: d.missingPercentage,
          itemStyle: { color: d.missingPercentage >= 50 ? '#dc2626' : d.missingPercentage >= 25 ? '#f97316' : '#eab308' },
        })),
        barWidth: '60%',
        label: { show: true, position: 'right', formatter: '{c}%', fontSize: 10 },
      }],
      markLine: {
        data: [{ xAxis: 50 }],
        lineStyle: { color: '#ef4444', type: 'dashed' },
        label: { formatter: '50% threshold', position: 'end' },
      },
    };
  }, [qualityReport]);

  const qualityGaugeOption = useMemo(() => {
    if (!qualityReport) return {};
    const score = qualityReport.overallScore;
    const color = score >= 80 ? '#22c55e' : score >= 60 ? '#eab308' : score >= 40 ? '#f97316' : '#ef4444';

    return {
      series: [{
        type: 'gauge',
        startAngle: 180,
        endAngle: 0,
        center: ['50%', '70%'],
        radius: '100%',
        min: 0,
        max: 100,
        splitNumber: 5,
        axisLine: { lineStyle: { width: 15, color: [[1, color]] } },
        pointer: { icon: 'path://M12.8,0.7l12,40.1H0.7L12.8,0.7z', length: '12%', width: 20, offsetCenter: [0, '-60%'], itemStyle: { color } },
        axisTick: { length: 12, lineStyle: { color: 'auto', width: 2 } },
        splitLine: { length: 20, lineStyle: { color: 'auto', width: 5 } },
        axisLabel: { color: '#666', fontSize: 12, distance: -60 },
        title: { offsetCenter: [0, '-10%'], fontSize: 16 },
        detail: { fontSize: 28, offsetCenter: [0, '-35%'], valueAnimation: true, formatter: '{value}', color },
        data: [{ value: score, name: 'Quality Score' }],
      }],
    };
  }, [qualityReport]);

  if (!summaryStats) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <LoadingSkeleton />
      </div>
    );
  }

  return (
    <div className="p-6 overflow-auto h-full">
      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatCard title="Total Rows" value={summaryStats.totalRows.toLocaleString()} icon={<FileText />} color="#3b82f6" />
        <StatCard title="Total Columns" value={summaryStats.totalColumns} icon={<Columns />} color="#8b5cf6" />
        <StatCard title="Total Nulls" value={summaryStats.totalNullValues.toLocaleString()} subtitle={`${summaryStats.nullPercentage.toFixed(1)}%`} icon={<AlertTriangle />} color="#eab308" />
        <StatCard title="Duplicate Rows" value={summaryStats.duplicateRowCount.toLocaleString()} icon={<Copy />} color="#f97316" />
      </div>

      <div className="grid grid-cols-3 gap-6 mb-6">
        <div className="bg-card border rounded-lg p-4">
          <h3 className="text-lg font-semibold mb-4">Column Type Breakdown</h3>
          <ReactECharts option={pieOption} style={{ height: 280 }} opts={{ renderer: 'canvas' }} />
        </div>

        <div className="bg-card border rounded-lg p-4 col-span-2">
          <h3 className="text-lg font-semibold mb-4">Missing Data by Column (Top 10)</h3>
          {nullBarOption.series ? (
            <ReactECharts option={nullBarOption} style={{ height: 280 }} opts={{ renderer: 'canvas' }} />
          ) : (
            <div className="h-280 flex items-center justify-center text-muted-foreground">No missing data</div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="bg-card border rounded-lg p-4">
          <h3 className="text-lg font-semibold mb-4">Data Quality Score</h3>
          <ReactECharts option={qualityGaugeOption} style={{ height: 200 }} opts={{ renderer: 'canvas' }} />
        </div>

        <div className="bg-card border rounded-lg p-4 col-span-2">
          <h3 className="text-lg font-semibold mb-4">Data Source Overview</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="flex justify-between items-center p-2 bg-muted/50 rounded">
                <span className="text-muted-foreground">Source Type</span>
                <span className="font-medium">
                  {dataModel ? (
                    <span className="flex items-center gap-1 text-blue-400">
                      <Database className="w-4 h-4" /> Database
                    </span>
                  ) : (
                    'File'
                  )}
                </span>
              </div>
              {dataModel ? (
                <div className="flex justify-between items-center p-2 bg-muted/50 rounded">
                  <span className="text-muted-foreground">Database</span>
                  <span className="font-medium truncate max-w-[200px]">{dataModel.dataSource.name || 'Database'}</span>
                </div>
              ) : (
                <div className="flex justify-between items-center p-2 bg-muted/50 rounded">
                  <span className="text-muted-foreground">File Name</span>
                  <span className="font-medium truncate max-w-[200px]">{currentFile?.metadata.name || 'Unknown'}</span>
                </div>
              )}
              <div className="flex justify-between items-center p-2 bg-muted/50 rounded">
                <span className="text-muted-foreground">Estimated Memory</span>
                <span className="font-medium">{summaryStats.estimatedMemoryMB.toFixed(2)} MB</span>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center p-2 bg-muted/50 rounded">
                <span className="text-muted-foreground">Unique Values</span>
                <span className="font-medium">{summaryStats.totalUniqueValues.toLocaleString()}</span>
              </div>
              {dataModel ? (
                <div className="flex justify-between items-center p-2 bg-muted/50 rounded">
                  <span className="text-muted-foreground">Tables Loaded</span>
                  <span className="font-medium">{dataModel.dataSource.metadata?.rowCount ? 'Multiple' : '1'}</span>
                </div>
              ) : (
                <div className="flex justify-between items-center p-2 bg-muted/50 rounded">
                  <span className="text-muted-foreground">Sheets</span>
                  <span className="font-medium">{currentFile?.metadata.sheets.join(', ') || '1'}</span>
                </div>
              )}
              <div className="flex justify-between items-center p-2 bg-muted/50 rounded">
                <span className="text-muted-foreground">Mixed Types</span>
                <span className="font-medium">{(summaryStats.columnTypes.mixed + summaryStats.columnTypes.empty)} columns</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
