import { useState, useCallback } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileJson,
  Image,
  FileImage,
  ChevronRight,
  BarChart3,
  LineChart,
  PieChart,
  ScatterChart,
  LayoutDashboard,
  FileCode,
  Upload,
  FileType,
} from 'lucide-react';
import { useAnalytics } from '@/hooks/useAnalytics';
import { useFileStore } from '@/store/fileStore';
import {
  exportDashboardToExcel,
  exportChartConfigJSON,
  type ChartData,
} from '@/lib/chartExporter';
import { exportToPDF } from '@/lib/pdfReportGenerator';

export function ChartExportPanel({ className }: { className?: string }) {
  const { currentFile } = useFileStore();
  const { rows, columns, columnTypes, numericColumns } = useAnalytics();
  const [selectedCharts, setSelectedCharts] = useState<string[]>(['bar', 'line', 'pie']);
  const [exportStatus, setExportStatus] = useState<string>('');

  const chartTypes = [
    { id: 'bar', label: 'Bar Chart', icon: BarChart3, description: 'Vertical/Horizontal bars' },
    { id: 'line', label: 'Line Chart', icon: LineChart, description: 'Trend over time' },
    { id: 'pie', label: 'Pie Chart', icon: PieChart, description: 'Part to whole' },
    { id: 'scatter', label: 'Scatter Plot', icon: ScatterChart, description: 'X/Y correlation' },
    { id: 'area', label: 'Area Chart', icon: LayoutDashboard, description: 'Filled line' },
  ];

  const generateChartData = useCallback((type: string): ChartData | null => {
    if (numericColumns.length === 0 || rows.length === 0) return null;

    const numericCol = numericColumns[0];
    const textCol = columns.find(c => columnTypes[c] === 'text') || columns[0];

    switch (type) {
      case 'bar':
      case 'line':
      case 'area': {
        const grouped = new Map<string, number>();
        rows.forEach(row => {
          const key = String(row[textCol] || 'Unknown');
          const val = Number(row[numericCol]) || 0;
          grouped.set(key, (grouped.get(key) || 0) + val);
        });

        const topEntries = [...grouped.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 15);

        return {
          type: type as ChartData['type'],
          title: `${numericCol} by ${textCol}`,
          data: topEntries.map(([name, value]) => ({ name, value })),
          xAxis: textCol,
          yAxis: numericCol,
          nameField: 'name',
          valueField: 'value',
          width: 15,
          height: 12,
        };
      }
      case 'pie': {
        const grouped = new Map<string, number>();
        rows.slice(0, 100).forEach(row => {
          const key = String(row[textCol] || 'Unknown');
          const val = Number(row[numericCol]) || 1;
          grouped.set(key, (grouped.get(key) || 0) + val);
        });

        const topEntries = [...grouped.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 10);

        return {
          type: 'pie',
          title: `Distribution of ${textCol}`,
          data: topEntries.map(([name, value]) => ({ name, value })),
          nameField: 'name',
          valueField: 'value',
          width: 12,
          height: 10,
        };
      }
      case 'scatter':
        if (numericColumns.length < 2) return null;
        return {
          type: 'scatter',
          title: `${numericColumns[0]} vs ${numericColumns[1]}`,
          data: rows.slice(0, 200).map(row => ({
            x: Number(row[numericColumns[0]]) || 0,
            y: Number(row[numericColumns[1]]) || 0,
          })),
          xAxis: numericColumns[0],
          yAxis: numericColumns[1],
          width: 14,
          height: 10,
        };
      default:
        return null;
    }
  }, [rows, columns, numericColumns, columnTypes]);

  const handleExportExcel = async () => {
    if (!currentFile || rows.length === 0) return;

    try {
      setExportStatus('Generating charts...');
      const charts: ChartData[] = [];

      for (const type of selectedCharts) {
        const chart = generateChartData(type);
        if (chart) charts.push(chart);
      }

      if (charts.length === 0) {
        setExportStatus('No chart data available');
        return;
      }

      setExportStatus('Creating Excel file...');
      const buffer = await exportDashboardToExcel(charts, rows, currentFile.metadata.name);

      const blob = new Blob([new Uint8Array(buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Dashboard_${currentFile.metadata.name.replace(/\.[^.]+$/, '')}_${Date.now()}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);

      setExportStatus(`Exported ${charts.length} charts to Excel`);
      setTimeout(() => setExportStatus(''), 3000);
    } catch (err) {
      setExportStatus(`Export failed: ${err}`);
    }
  };

  const handleExportPDF = async () => {
    if (!currentFile || rows.length === 0) return;

    try {
      setExportStatus('Generating PDF report...');
      const chartSelectors = ['.echarts-for-react canvas', '.chart-container canvas'];
      const charts: ChartData[] = [];
      for (const type of selectedCharts) {
        const chart = generateChartData(type);
        if (chart) charts.push(chart);
      }

      await exportToPDF(
        'Dashboard Report',
        null,
        null,
        null,
        chartSelectors,
        {
          title: `${currentFile.metadata.name.replace(/\.[^.]+$/, '')} Dashboard`,
          subtitle: `Generated ${new Date().toLocaleDateString()}`,
          author: 'DataInsight Analytics Tool',
          includeSummary: false,
          includeQuality: false,
          includeCorrelations: false,
          includeCharts: true,
        }
      );

      setExportStatus('PDF report generated');
      setTimeout(() => setExportStatus(''), 3000);
    } catch (err) {
      setExportStatus(`PDF export failed: ${err}`);
    }
  };

  const handleExportJSON = () => {
    if (!currentFile || rows.length === 0) return;

    const charts: ChartData[] = [];
    for (const type of selectedCharts) {
      const chart = generateChartData(type);
      if (chart) charts.push(chart);
    }

    const json = exportChartConfigJSON(charts, rows, currentFile.metadata.name);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Dashboard_${currentFile.metadata.name.replace(/\.[^.]+$/, '')}_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);

    setExportStatus('Exported chart configuration');
    setTimeout(() => setExportStatus(''), 3000);
  };

  const handleImportJSON = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      try {
        const text = await file.text();
        const config = JSON.parse(text);
        if (config.charts && config.version) {
          setExportStatus(`Imported ${config.charts.length} charts from ${file.name}`);
        } else {
          setExportStatus('Invalid chart configuration file');
        }
      } catch {
        setExportStatus('Failed to parse JSON file');
      }
      setTimeout(() => setExportStatus(''), 3000);
    };
    input.click();
  };

  const toggleChartType = (id: string) => {
    setSelectedCharts(prev =>
      prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]
    );
  };

  return (
    <div className={`bg-card border rounded-lg p-4 ${className}`}>
      <h3 className="font-semibold mb-4 flex items-center gap-2">
        <LayoutDashboard className="w-5 h-5" />
        Export Dashboard
      </h3>

      <p className="text-sm text-muted-foreground mb-4">
        Export charts and data to Excel or JSON for use in your spreadsheets.
      </p>

      <div className="space-y-3 mb-4">
        <label className="text-sm font-medium">Select Charts to Export:</label>
        <div className="grid grid-cols-2 gap-2">
          {chartTypes.map(({ id, label, icon: Icon, description }) => (
            <button
              key={id}
              onClick={() => toggleChartType(id)}
              className={`flex items-center gap-2 p-2 rounded border text-left text-sm transition-colors ${
                selectedCharts.includes(id)
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border hover:bg-muted'
              }`}
            >
              <Icon className="w-4 h-4" />
              <div>
                <div className="font-medium">{label}</div>
                <div className="text-xs text-muted-foreground">{description}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <button
          onClick={handleExportExcel}
          disabled={rows.length === 0 || selectedCharts.length === 0}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Export to Excel Dashboard
          <ChevronRight className="w-4 h-4" />
        </button>

        <button
          onClick={handleExportPDF}
          disabled={rows.length === 0 || selectedCharts.length === 0}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
        >
          <FileType className="w-4 h-4" />
          Export as PDF Report
        </button>

        <button
          onClick={handleExportJSON}
          disabled={rows.length === 0 || selectedCharts.length === 0}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
        >
          <FileJson className="w-4 h-4" />
          Export Chart Config (JSON)
        </button>

        <button
          onClick={handleImportJSON}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-dashed border-border rounded-lg hover:bg-muted transition-colors"
        >
          <Upload className="w-4 h-4" />
          Import Chart Config
        </button>
      </div>

      {exportStatus && (
        <div className="mt-4 p-2 bg-muted rounded text-sm text-center">
          {exportStatus}
        </div>
      )}

      <div className="mt-4 p-3 bg-muted/50 rounded-lg">
        <h4 className="text-sm font-medium mb-2">How to use in Excel:</h4>
        <ol className="text-xs text-muted-foreground space-y-1">
          <li>1. Export opens the Excel file with chart data</li>
          <li>2. Select data range → Insert → Charts</li>
          <li>3. Or import JSON config for saved chart layouts</li>
        </ol>
      </div>
    </div>
  );
}
