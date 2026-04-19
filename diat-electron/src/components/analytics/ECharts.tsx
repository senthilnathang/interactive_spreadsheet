import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';

interface BaseChartProps {
  data: Record<string, unknown>[];
  xAxis?: string;
  yAxis?: string | string[];
  title?: string;
  height?: number;
  darkMode?: boolean;
}

export function BarChart({ data, xAxis, yAxis, title, height = 300, darkMode = true, type = 'bar', stacked = false, horizontal = false }: BaseChartProps & { type?: 'bar' | 'line' | 'area'; stacked?: boolean; horizontal?: boolean }) {
  const option = useMemo(() => {
    if (!data || data.length === 0) return {};
    
    const categories = data.map(d => String(d[xAxis || 'name']));
    const series = (Array.isArray(yAxis) ? yAxis : [yAxis]).filter(Boolean).map(y => ({
      name: String(y),
      type: type === 'area' ? 'line' : type,
      data: data.map(d => {
        const val = Number(d[y as string]);
        return isNaN(val) ? 0 : val;
      }),
      smooth: type === 'line' || type === 'area',
      areaStyle: type === 'area' ? { opacity: 0.3 } : undefined,
      stack: stacked ? 'total' : undefined,
    }));

    return {
      title: title ? { text: title, left: 'center' } : undefined,
      tooltip: { trigger: 'axis' },
      legend: series.length > 1 ? {} : undefined,
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: horizontal ? { type: 'value' } : { type: 'category', data: categories, axisLabel: { rotate: 30 } },
      yAxis: horizontal ? { type: 'category', data: categories } : { type: 'value' },
      series,
    };
  }, [data, xAxis, yAxis, title, darkMode, type, stacked, horizontal]);

  return <ReactECharts option={option} style={{ height }} opts={{ renderer: 'canvas' }} />;
}

export function PieChartComponent({ data, nameField = 'name', valueField = 'value', title, height = 300, darkMode = true, roseType = false }: BaseChartProps & { nameField?: string; valueField?: string; roseType?: boolean }) {
  const option = useMemo(() => {
    if (!data || data.length === 0) return {};
    
    return {
      title: title ? { text: title, left: 'center' } : undefined,
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: { orient: 'vertical', left: 'left' },
      series: [{
        type: 'pie',
        radius: ['40%', '70%'],
        roseType: roseType ? 'radius' : undefined,
        data: data.map(d => ({
          name: String(d[nameField]),
          value: Number(d[valueField]) || 0,
        })),
        emphasis: { itemStyle: { shadowBlur: 10, shadowOffsetX: 0, shadowColor: 'rgba(0, 0, 0, 0.5)' },
        },
        label: { formatter: '{b}: {d}%' },
      }],
    };
  }, [data, nameField, valueField, title, darkMode, roseType]);

  return <ReactECharts option={option} style={{ height }} opts={{ renderer: 'canvas' }} />;
}

export function LineChart({ data, xAxis, yAxis, title, height = 300, darkMode = true }: BaseChartProps) {
  return <BarChart data={data} xAxis={xAxis} yAxis={yAxis} title={title} height={height} darkMode={darkMode} type="line" />;
}

export function AreaChart({ data, xAxis, yAxis, title, height = 300, darkMode = true }: BaseChartProps) {
  return <BarChart data={data} xAxis={xAxis} yAxis={yAxis} title={title} height={height} darkMode={darkMode} type="area" />;
}

export function ScatterChart({ data, xField = 'x', yField = 'y', title, height = 300, darkMode = true }: BaseChartProps & { xField?: string; yField?: string }) {
  const option = useMemo(() => {
    if (!data || data.length === 0) return {};
    
    return {
      title: title ? { text: title, left: 'center' } : undefined,
      tooltip: { trigger: 'item' },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: { type: 'value' },
      yAxis: { type: 'value' },
      series: [{
        type: 'scatter',
        symbolSize: 10,
        data: data.map(d => [Number(d[xField]) || 0, Number(d[yField]) || 0]),
      }],
    };
  }, [data, xField, yField, title, darkMode]);

  return <ReactECharts option={option} style={{ height }} opts={{ renderer: 'canvas' }} />;
}

export function GaugeChart({ data, nameField = 'name', valueField = 'value', title, height = 200, darkMode = true }: BaseChartProps & { nameField?: string; valueField?: string }) {
  const option = useMemo(() => {
    if (!data || data.length === 0) return {};
    const item = data[0];
    const value = Number(item[valueField]) || 0;
    const color = value >= 80 ? '#22c55e' : value >= 60 ? '#eab308' : value >= 40 ? '#f97316' : '#ef4444';
    
    return {
      title: title ? { text: title, left: 'center' } : undefined,
      series: [{
        type: 'gauge',
        startAngle: 180,
        endAngle: 0,
        center: ['50%', '70%'],
        radius: '90%',
        min: 0,
        max: 100,
        splitNumber: 5,
        axisLine: { lineStyle: { width: 6, color: [[1, color]] } },
        pointer: { icon: 'path://M12.8,0.7l12,40.1H0.7L12.8,0.7z', length: '12%', width: 20, offsetCenter: [0, '-60%'], itemStyle: { color } },
        axisTick: { length: 12, lineStyle: { color: 'auto', width: 2 } },
        splitLine: { length: 20, lineStyle: { color: 'auto', width: 5 } },
        axisLabel: { color: '#666', fontSize: 12, distance: -60 },
        title: { offsetCenter: [0, '-10%'], fontSize: 16 },
        detail: { fontSize: 30, offsetCenter: [0, '-35%'], valueAnimation: true, formatter: '{value}%', color },
        data: [{ value, name: String(item[nameField]) }],
      }],
    };
  }, [data, nameField, valueField, title, darkMode]);

  return <ReactECharts option={option} style={{ height }} opts={{ renderer: 'canvas' }} />;
}

export function TreemapChart({ data, nameField = 'name', valueField = 'value', title, height = 400, darkMode = true }: BaseChartProps & { nameField?: string; valueField?: string }) {
  const option = useMemo(() => {
    if (!data || data.length === 0) return {};
    
    return {
      title: title ? { text: title, left: 'center' } : undefined,
      tooltip: { trigger: 'item' },
      series: [{
        type: 'treemap',
        data: [{
          name: 'root',
          children: data.map(item => ({
            name: String(item[nameField]),
            value: Number(item[valueField]) || 0,
          })),
        }],
        leafDepth: 2,
        label: { show: true, formatter: '{b}' },
        itemStyle: { borderColor: darkMode ? '#1a1a1a' : '#fff' },
      }],
    };
  }, [data, nameField, valueField, title, darkMode]);

  return <ReactECharts option={option} style={{ height }} opts={{ renderer: 'canvas' }} />;
}

export function SunburstChart({ data, nameField = 'name', valueField = 'value', title, height = 400, darkMode = true }: BaseChartProps & { nameField?: string; valueField?: string }) {
  const option = useMemo(() => {
    if (!data || data.length === 0) return {};
    
    return {
      title: title ? { text: title, left: 'center' } : undefined,
      tooltip: { trigger: 'item' },
      series: [{
        type: 'sunburst',
        data: data.map(item => ({
          name: String(item[nameField]),
          value: Number(item[valueField]) || 0,
          itemStyle: { borderRadius: 4 },
        })),
        radius: [0, '90%'],
        label: { rotate: 'radial' },
      }],
    };
  }, [data, nameField, valueField, title, darkMode]);

  return <ReactECharts option={option} style={{ height }} opts={{ renderer: 'canvas' }} />;
}

export function FunnelChart({ data, nameField = 'name', valueField = 'value', title, height = 300, darkMode = true }: BaseChartProps & { nameField?: string; valueField?: string }) {
  const option = useMemo(() => {
    if (!data || data.length === 0) return {};
    
    return {
      title: title ? { text: title, left: 'center' } : undefined,
      tooltip: { trigger: 'item' },
      series: [{
        type: 'funnel',
        left: '10%',
        top: 30,
        bottom: 30,
        width: '80%',
        minSize: '0%',
        maxSize: '100%',
        sort: 'descending',
        gap: 2,
        label: { show: true, position: 'inside', formatter: '{b}' },
        data: data.map(item => ({
          name: String(item[nameField]),
          value: Number(item[valueField]) || 0,
        })),
      }],
    };
  }, [data, nameField, valueField, title, darkMode]);

  return <ReactECharts option={option} style={{ height }} opts={{ renderer: 'canvas' }} />;
}

export function RadarChart({ data, indicators = ['Value 1', 'Value 2', 'Value 3', 'Value 4', 'Value 5'], title, height = 300, darkMode = true }: { data: Record<string, unknown>[]; indicators?: string[]; title?: string; height?: number; darkMode?: boolean }) {
  const option = useMemo(() => {
    if (!data || data.length === 0) return {};
    const values = indicators.map(ind => Number(data[0]?.[ind]) || 0);
    
    return {
      title: title ? { text: title, left: 'center' } : undefined,
      tooltip: {},
      radar: {
        indicator: indicators.map((name, i) => ({
          name,
          max: Math.max(...data.map(d => Number(d[indicators[i]]) || 0), 100),
        })),
        radius: '65%',
      },
      series: [{
        type: 'radar',
        data: [{
          values,
          name: 'Current',
          areaStyle: { opacity: 0.3 },
        }],
      }],
    };
  }, [data, indicators, title, darkMode]);

  return <ReactECharts option={option} style={{ height }} opts={{ renderer: 'canvas' }} />;
}

export function HeatmapChart({ data, xCategory, yCategory, valueField = 'value', title, height = 300, darkMode = true }: BaseChartProps & { xCategory: string[]; yCategory: string[]; valueField?: string }) {
  const option = useMemo(() => {
    if (!data || data.length === 0) return {};
    
    const maxVal = Math.max(...data.map(d => Number(d[valueField]) || 0));
    
    return {
      title: title ? { text: title, left: 'center' } : undefined,
      tooltip: { position: 'top' },
      grid: { left: '2%', right: '10%', top: '10%', bottom: '10%', containLabel: true },
      xAxis: { type: 'category', data: xCategory, splitArea: { show: true } },
      yAxis: { type: 'category', data: yCategory, splitArea: { show: true } },
      visualMap: { min: 0, max: maxVal, calculable: true, orient: 'vertical', right: '2%', top: 'center', inRange: { color: ['#50a3ba', '#eac736', '#d94e5d'] } },
      series: [{
        type: 'heatmap',
        data: data.map(d => {
          const xIdx = xCategory.indexOf(String(d[xCategory[0]]));
          const yIdx = yCategory.indexOf(String(d[yCategory[0]]));
          return [xIdx >= 0 ? xIdx : 0, yIdx >= 0 ? yIdx : 0, Number(d[valueField]) || 0];
        }),
        label: { show: true },
        emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0, 0, 0, 0.5)' } },
      }],
    };
  }, [data, xCategory, yCategory, valueField, title, darkMode]);

  return <ReactECharts option={option} style={{ height }} opts={{ renderer: 'canvas' }} />;
}

export function Dashboard({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4">{children}</div>;
}

export function DashboardCard({ title, children, span = 1 }: { title?: string; children: React.ReactNode; span?: number }) {
  return (
    <div className={`bg-card border rounded-lg p-4 col-span-${span}`}>
      {title && <h3 className="text-sm font-medium mb-3">{title}</h3>}
      {children}
    </div>
  );
}

export function SankeyChart({ data, sourceField = 'source', targetField = 'target', valueField = 'value', title, height = 400, darkMode = true }: BaseChartProps & { sourceField?: string; targetField?: string; valueField?: string }) {
  const option = useMemo(() => {
    if (!data || data.length === 0) return {};
    
    const nodes = new Set<string>();
    const links = data.map(d => {
      const source = String(d[sourceField]);
      const target = String(d[targetField]);
      nodes.add(source);
      nodes.add(target);
      return { source, target, value: Number(d[valueField]) || 0 };
    });

    return {
      title: title ? { text: title, left: 'center' } : undefined,
      tooltip: { trigger: 'item', triggerOn: 'mousemove' },
      series: [{
        type: 'sankey',
        layout: 'none',
        emphasis: { focus: 'adjacency' },
        nodeAlign: 'left',
        data: Array.from(nodes).map(name => ({ name })),
        links,
        lineStyle: { color: 'gradient', curveness: 0.5 },
        itemStyle: { borderWidth: 1 },
        label: { position: 'right' },
      }],
    };
  }, [data, sourceField, targetField, valueField, title, darkMode]);

  return <ReactECharts option={option} style={{ height }} opts={{ renderer: 'canvas' }} />;
}

export function ParallelChart({ data, axes = ['axis1', 'axis2', 'axis3', 'axis4'], title, height = 400, darkMode = true }: BaseChartProps & { axes?: string[] }) {
  const option = useMemo(() => {
    if (!data || data.length === 0 || axes.length < 2) return {};
    
    return {
      title: title ? { text: title, left: 'center' } : undefined,
      tooltip: { trigger: 'item' },
      parallelAxis: axes.map((axis, i) => ({
        dim: i,
        name: axis,
        axisLabel: { rotate: 30 },
      })),
      parallel: { left: '5%', right: '10%', bottom: '10%', top: '20%' },
      series: [{
        type: 'parallel',
        lineStyle: { width: 2, opacity: 0.5 },
        data: data.map(d => axes.map(axis => Number(d[axis]) || 0)),
      }],
    };
  }, [data, axes, title, darkMode]);

  return <ReactECharts option={option} style={{ height }} opts={{ renderer: 'canvas' }} />;
}

export function GraphChart({ data, sourceField = 'source', targetField = 'target', valueField = 'value', title, height = 400, darkMode = true }: BaseChartProps & { sourceField?: string; targetField?: string; valueField?: string }) {
  const option = useMemo(() => {
    if (!data || data.length === 0) return {};
    
    const nodes = new Map<string, { name: string; value: number }>();
    const links = data.map(d => {
      const source = String(d[sourceField]);
      const target = String(d[targetField]);
      const value = Number(d[valueField]) || 1;
      nodes.set(source, { name: source, value: 0 });
      nodes.set(target, { name: target, value: (nodes.get(target)?.value || 0) + value });
      return { source, target, value };
    });

    return {
      title: title ? { text: title, left: 'center' } : undefined,
      tooltip: { trigger: 'item' },
      series: [{
        type: 'graph',
        layout: 'force',
        roam: true,
        draggable: true,
        label: { show: true, position: 'right' },
        edgeSymbol: ['circle', 'arrow'],
        edgeSymbolSize: [4, 10],
        data: Array.from(nodes.values()),
        links,
        lineStyle: { width: 2, curveness: 0.3 },
        emphasis: { focus: 'adjacency', lineStyle: { width: 4 } },
        force: { repulsion: 100, edgeLength: 100 },
      }],
    };
  }, [data, sourceField, targetField, valueField, title, darkMode]);

  return <ReactECharts option={option} style={{ height }} opts={{ renderer: 'canvas' }} />;
}

export function KlineChart({ data, openField = 'open', closeField = 'close', highField = 'high', lowField = 'low', categoryField = 'date', title, height = 400, darkMode = true }: BaseChartProps & { openField?: string; closeField?: string; highField?: string; lowField?: string; categoryField?: string }) {
  const option = useMemo(() => {
    if (!data || data.length === 0) return {};
    
    const categories = data.map(d => String(d[categoryField]));
    const kData = data.map(d => [Number(d[openField]), Number(d[closeField]), Number(d[lowField]), Number(d[highField])]);

    return {
      title: title ? { text: title, left: 'center' } : undefined,
      tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
      grid: { left: '10%', right: '10%', bottom: '15%', top: '15%' },
      xAxis: { type: 'category', data: categories, boundaryGap: true, axisLabel: { rotate: 30 } },
      yAxis: { scale: true, splitArea: { show: true } },
      series: [{
        type: 'candlestick',
        data: kData,
        itemStyle: {
          color0: '#ef4444',
          color: '#22c55e',
          borderColor0: '#ef4444',
          borderColor: '#22c55e',
        },
      }],
    };
  }, [data, openField, closeField, highField, lowField, categoryField, title, darkMode]);

  return <ReactECharts option={option} style={{ height }} opts={{ renderer: 'canvas' }} />;
}

export function LiquidChart({ data, nameField = 'name', valueField = 'value', title, height = 200, darkMode = true }: BaseChartProps & { nameField?: string; valueField?: string }) {
  const option = useMemo(() => {
    if (!data || data.length === 0) return {};
    const item = data[0];
    const value = Number(item[valueField]) || 0;
    
    return {
      title: title ? { text: title, left: 'center' } : undefined,
      series: [{
        type: 'liquidFill',
        data: [value / 100],
        shape: 'circle',
        outline: { show: false },
        backgroundStyle: { borderColor: '#transparent', borderWidth: 0 },
        itemStyle: { opacity: 0.6 },
        label: { show: true, formatter: `${(value).toFixed(1)}%`, fontSize: 24 },
        center: ['50%', '50%'],
        radius: '80%',
      }],
    };
  }, [data, nameField, valueField, title, darkMode]);

  return <ReactECharts option={option} style={{ height }} opts={{ renderer: 'canvas' }} />;
}

export function WordCloudChart({ data, nameField = 'name', valueField = 'value', title, height = 400, darkMode = true }: BaseChartProps & { nameField?: string; valueField?: string }) {
  const option = useMemo(() => {
    if (!data || data.length === 0) return {};
    
    const words = data.slice(0, 50).map(item => ({
      name: String(item[nameField]),
      value: Number(item[valueField]) || 1,
    }));

    return {
      title: title ? { text: title, left: 'center' } : undefined,
      tooltip: { show: true },
      series: [{
        type: 'wordCloud',
        shape: 'circle',
        left: 'center',
        top: 'center',
        width: '90%',
        height: '90%',
        sizeRange: [14, 60],
        rotationRange: [-45, 45],
        rotationStep: 15,
        gridSize: 8,
        drawOutOfBound: false,
        textStyle: {
          fontFamily: 'sans-serif',
          fontWeight: 'bold',
          color: () => {
            const colors = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
            return colors[Math.floor(Math.random() * colors.length)];
          },
        },
        emphasis: { textStyle: { shadowBlur: 10, shadowColor: '#333' } },
        data: words,
      }],
    };
  }, [data, nameField, valueField, title, darkMode]);

  return <ReactECharts option={option} style={{ height }} opts={{ renderer: 'canvas' }} />;
}
