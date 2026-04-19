import { useState, useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import { useAnalytics } from '@/hooks/useAnalytics';
import { AlertCircle, X } from 'lucide-react';

export function CorrelationMatrix() {
  const { correlationMatrix, numericColumns, rows } = useAnalytics();
  const [selectedPair, setSelectedPair] = useState<{ col1: string; col2: string } | null>(null);
  const [showOnlyStrong, setShowOnlyStrong] = useState(false);

  const getColor = (corr: number) => {
    const abs = Math.abs(corr);
    if (corr > 0) {
      return `rgba(59, 130, 246, ${0.3 + abs * 0.7})`;
    } else {
      return `rgba(239, 68, 68, ${0.3 + abs * 0.7})`;
    }
  };

  const heatmapOption = useMemo(() => {
    if (!correlationMatrix) return {};
    const { columns, matrix } = correlationMatrix;

    return {
      tooltip: {
        trigger: 'item',
        formatter: (params: { data: number[] }) => {
          const [x, y, v] = params.data;
          return `${columns[x]} vs ${columns[y]}<br/>Correlation: <b>${v.toFixed(4)}</b>`;
        },
      },
      grid: { left: '2%', right: '15%', bottom: '15%', containLabel: true },
      xAxis: { type: 'category' as const, data: columns, axisLabel: { rotate: 45, fontSize: 10 }, axisTick: { alignWithLabel: true } },
      yAxis: { type: 'category' as const, data: columns, axisLabel: { fontSize: 10 } },
      visualMap: {
        min: -1, max: 1, calculable: true, orient: 'vertical', right: '0%', top: 'center',
        inRange: { color: ['#ef4444', '#fff', '#3b82f6'] },
        formatter: (value: number) => value.toFixed(2),
      },
      series: [{
        type: 'heatmap' as const,
        data: matrix.flatMap((row, i) => row.map((v, j) => [j, i, v])),
        emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0, 0, 0, 0.5)' } },
      }],
    };
  }, [correlationMatrix]);

  const scatterOption = useMemo(() => {
    if (!selectedPair || !correlationMatrix) return {};
    const { col1, col2 } = selectedPair;
    const data = rows
      .map(r => [Number(r[col1]), Number(r[col2])])
      .filter(([x, y]) => !isNaN(x) && !isNaN(y));

    const corrIndex = correlationMatrix.columns.indexOf(col1);
    const corrWith = correlationMatrix.columns.indexOf(col2);
    const corr = corrIndex >= 0 && corrWith >= 0 
      ? correlationMatrix.matrix[corrIndex][corrWith] 
      : 0;

    return {
      title: { text: `${col1} vs ${col2}`, subtext: `Correlation: ${corr.toFixed(4)}`, left: 'center' },
      tooltip: { trigger: 'item', formatter: (params: { value: number[] }) => 
        `${col1}: ${params.value[0].toFixed(2)}<br/>${col2}: ${params.value[1].toFixed(2)}` },
      grid: { left: '3%', right: '8%', bottom: '10%', containLabel: true },
      xAxis: { type: 'value' as const, name: col1, nameLocation: 'center' as const, nameGap: 30, scale: true },
      yAxis: { type: 'value' as const, name: col2, nameLocation: 'center' as const, nameGap: 50, scale: true },
      series: [{
        type: 'scatter' as const,
        symbolSize: 8,
        data,
        itemStyle: { color: getColor(corr), opacity: 0.6 },
        emphasis: { scale: true },
      }],
    };
  }, [selectedPair, rows, correlationMatrix]);

  const distributionOption = useMemo(() => {
    if (!selectedPair || !correlationMatrix) return {};
    const { col1, col2 } = selectedPair;
    const data = rows.map(r => ({ x: Number(r[col1]), y: Number(r[col2]) })).filter(d => !isNaN(d.x) && !isNaN(d.y));

    return {
      title: { text: `Distribution: ${col1} vs ${col2}`, left: 'center' },
      tooltip: { trigger: 'axis' },
      legend: { data: [col1, col2], top: 'bottom' },
      grid: { left: '3%', right: '4%', bottom: '10%', containLabel: true },
      xAxis: { type: 'category' as const, data: Array.from({ length: 10 }, (_, i) => `Q${i + 1}`), name: col1 },
      yAxis: { type: 'value' as const, name: col2 },
      series: [
        { name: col1, type: 'bar' as const, data: [] },
        { name: col2, type: 'bar' as const, data: [] },
      ],
    };
  }, [selectedPair, rows, correlationMatrix]);

  if (!correlationMatrix) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
        <AlertCircle className="w-12 h-12 mb-4 opacity-50" />
        <h2 className="text-xl font-semibold mb-2">No Correlation Data</h2>
        <p className="text-center max-w-md">This feature requires at least 2 numeric columns.<br />Current: {numericColumns.length}</p>
      </div>
    );
  }

  const { strongCorrelations, moderateCorrelations } = correlationMatrix;

  return (
    <div className="flex flex-col h-full p-6 overflow-auto">
      <div className="mb-4">
        <h2 className="text-2xl font-bold mb-1">Correlation Matrix</h2>
        <p className="text-muted-foreground text-sm">Pearson correlation between numeric columns. Click cells for scatter plot.</p>
      </div>

      <div className="flex gap-4 mb-4">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={showOnlyStrong} onChange={(e) => setShowOnlyStrong(e.target.checked)} className="rounded" />
          Show only strong correlations (|r| ≥ 0.5)
        </label>
      </div>

      {strongCorrelations.length > 0 && (
        <div className="mb-4 bg-card border rounded-lg p-4">
          <h3 className="font-semibold mb-2 text-orange-500">Strong Correlations (|r| ≥ 0.8)</h3>
          <div className="flex flex-wrap gap-2">
            {strongCorrelations.map(pair => (
              <button
                key={`${pair.col1}-${pair.col2}`}
                onClick={() => setSelectedPair({ col1: pair.col1, col2: pair.col2 })}
                className="px-3 py-1.5 bg-muted hover:bg-muted/80 rounded-lg text-sm flex items-center gap-2"
              >
                <span>{pair.col1} ↔ {pair.col2}</span>
                <span className="font-bold" style={{ color: pair.correlation > 0 ? '#3b82f6' : '#ef4444' }}>{pair.correlation.toFixed(2)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {moderateCorrelations.length > 0 && !showOnlyStrong && (
        <div className="mb-4 bg-card border rounded-lg p-4">
          <h3 className="font-semibold mb-2 text-blue-500">Moderate Correlations (0.5 ≤ |r| &lt; 0.8)</h3>
          <div className="flex flex-wrap gap-2">
            {moderateCorrelations.slice(0, 15).map(pair => (
              <button
                key={`${pair.col1}-${pair.col2}`}
                onClick={() => setSelectedPair({ col1: pair.col1, col2: pair.col2 })}
                className="px-3 py-1.5 bg-muted hover:bg-muted/80 rounded-lg text-sm flex items-center gap-2"
              >
                <span>{pair.col1} ↔ {pair.col2}</span>
                <span className="font-bold" style={{ color: pair.correlation > 0 ? '#3b82f6' : '#ef4444' }}>{pair.correlation.toFixed(2)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 flex-1">
        <div className="bg-card border rounded-lg p-4">
          <h3 className="font-semibold mb-2">Correlation Heatmap</h3>
          <ReactECharts option={heatmapOption} style={{ height: 400 }} opts={{ renderer: 'canvas' }} />
        </div>

        <div className="bg-card border rounded-lg p-4 flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold">Scatter Plot</h3>
            {selectedPair && (
              <button onClick={() => setSelectedPair(null)} className="p-1 hover:bg-muted rounded">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          {selectedPair ? (
            <ReactECharts option={scatterOption} style={{ height: 400 }} opts={{ renderer: 'canvas' }} />
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              Click a correlation above to view scatter plot
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
