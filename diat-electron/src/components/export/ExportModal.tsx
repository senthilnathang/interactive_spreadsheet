import { useState, useCallback } from 'react';
import {
  FileText,
  FileSpreadsheet,
  FileJson,
  Image,
  FileArchive,
  Download,
  X,
  CheckCircle,
  Loader2,
  LayoutDashboard,
  Upload,
  BarChart3,
  LineChart,
  PieChart,
  ScatterChart,
  FileType,
} from 'lucide-react';
import JSZip from 'jszip';
import { useFileStore } from '@/store/fileStore';
import { useAnalytics } from '@/hooks/useAnalytics';
import {
  exportToCSV,
  exportToJSON,
  exportToExcel,
} from '@/lib/exporters';
import {
  exportDashboardToExcel,
  exportChartConfigJSON,
  type ChartData,
} from '@/lib/chartExporter';
import { exportToPDF } from '@/lib/pdfReportGenerator';

interface ExportOption {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  extension: string;
}

const exportOptions: ExportOption[] = [
  {
    id: 'xlsx',
    name: 'Excel Report',
    description: 'Full analytics in Excel format with multiple sheets',
    icon: <FileSpreadsheet className="w-6 h-6" />,
    extension: 'xlsx',
  },
  {
    id: 'pdf',
    name: 'PDF Report',
    description: 'Professional PDF with charts and statistics',
    icon: <FileType className="w-6 h-6" />,
    extension: 'pdf',
  },
  {
    id: 'csv',
    name: 'CSV Summary',
    description: 'Flat CSV of all computed statistics',
    icon: <FileText className="w-6 h-6" />,
    extension: 'csv',
  },
  {
    id: 'json',
    name: 'JSON Export',
    description: 'Full analytics object as JSON',
    icon: <FileJson className="w-6 h-6" />,
    extension: 'json',
  },
  {
    id: 'png',
    name: 'PNG Charts',
    description: 'Save charts as PNG images',
    icon: <Image className="w-6 h-6" />,
    extension: 'png',
  },
  {
    id: 'zip',
    name: 'ZIP Bundle',
    description: 'All exports bundled together',
    icon: <FileArchive className="w-6 h-6" />,
    extension: 'zip',
  },
];

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ExportModal({ isOpen, onClose }: ExportModalProps) {
  const { currentFile } = useFileStore();
  const { summaryStats, qualityReport, correlationMatrix, rows, columns, columnTypes, numericColumns } = useAnalytics();
  const [selectedExports, setSelectedExports] = useState<string[]>(['xlsx']);
  const [isExporting, setIsExporting] = useState(false);
  const [exportComplete, setExportComplete] = useState(false);
  const [activeTab, setActiveTab] = useState<'analytics' | 'dashboard'>('analytics');
  const [selectedCharts, setSelectedCharts] = useState<string[]>(['bar', 'line', 'pie']);
  const [exportStatus, setExportStatus] = useState('');

  const chartTypes = [
    { id: 'bar', label: 'Bar', icon: BarChart3 },
    { id: 'line', label: 'Line', icon: LineChart },
    { id: 'pie', label: 'Pie', icon: PieChart },
    { id: 'scatter', label: 'Scatter', icon: ScatterChart },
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
        const topEntries = [...grouped.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15);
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
        const topEntries = [...grouped.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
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

  const handleExportDashboard = async () => {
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
      setExportStatus(`Exported ${charts.length} charts to Excel dashboard`);
      setTimeout(() => setExportStatus(''), 3000);
    } catch (err) {
      setExportStatus(`Export failed: ${err}`);
    }
  };

  const handleExportChartJSON = () => {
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

  const handleExportPNG = async () => {
    const charts = document.querySelectorAll('.echarts-for-react canvas');
    if (charts.length === 0) {
      setExportStatus('No charts available to export');
      return;
    }

    setExportStatus('Exporting charts as PNG...');
    const zip = new JSZip();
    
    charts.forEach((canvas, index) => {
      const dataUrl = (canvas as HTMLCanvasElement).toDataURL('image/png');
      const base64Data = dataUrl.split(',')[1];
      zip.file(`chart_${index + 1}.png`, base64Data, { base64: true });
    });

    const content = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(content);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Charts_${Date.now()}.zip`;
    a.click();
    URL.revokeObjectURL(url);
    
    setExportStatus(`Exported ${charts.length} charts as PNG`);
    setTimeout(() => setExportStatus(''), 3000);
  };

  const handleExportZIP = async () => {
    if (!currentFile) return;
    
    setExportStatus('Creating bundle...');
    const zip = new JSZip();
    const baseName = currentFile.metadata.name.replace(/\.[^.]+$/, '');

    try {
      setExportStatus('Generating Excel report...');
      const xlsxData = await exportToExcel(currentFile, summaryStats, qualityReport, correlationMatrix, { fileName: baseName });
      zip.file(`${baseName}_report.xlsx`, new Uint8Array(xlsxData));

      setExportStatus('Generating CSV...');
      if (summaryStats) {
        const csvContent = [
          'Metric,Value',
          `Total Rows,${summaryStats.totalRows}`,
          `Total Columns,${summaryStats.totalColumns}`,
          `Numeric Columns,${summaryStats.numericColumnsCount}`,
          `Text Columns,${summaryStats.textColumnsCount}`,
          `Date Columns,${summaryStats.dateColumnsCount}`,
          `Boolean Columns,${summaryStats.booleanColumnsCount}`,
          `Total Null Values,${summaryStats.totalNullValues}`,
          `Null Percentage,${summaryStats.nullPercentage.toFixed(2)}%`,
          `Duplicate Rows,${summaryStats.duplicateRowCount}`,
        ].join('\n');
        zip.file(`${baseName}_summary.csv`, csvContent);
      }

      setExportStatus('Generating JSON...');
      const jsonData = {
        metadata: currentFile.metadata,
        summary: summaryStats,
        quality: qualityReport,
        correlations: correlationMatrix,
        exportedAt: new Date().toISOString(),
      };
      zip.file(`${baseName}_analytics.json`, JSON.stringify(jsonData, null, 2));

      setExportStatus('Generating chart data...');
      const charts: ChartData[] = [];
      for (const type of selectedCharts) {
        const chart = generateChartData(type);
        if (chart) charts.push(chart);
      }
      if (charts.length > 0) {
        zip.file(`${baseName}_charts.json`, exportChartConfigJSON(charts, rows, currentFile.metadata.name));
      }

      setExportStatus('Creating ZIP file...');
      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = `DIAT_${baseName}_${Date.now()}.zip`;
      a.click();
      URL.revokeObjectURL(url);

      setExportStatus('Bundle exported successfully!');
      setTimeout(() => setExportStatus(''), 3000);
    } catch (err) {
      setExportStatus(`Export failed: ${err}`);
    }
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

  const toggleExport = useCallback((id: string) => {
    setSelectedExports((prev) =>
      prev.includes(id) ? prev.filter((e) => e !== id) : [...prev, id]
    );
  }, []);

  const handleExport = useCallback(async () => {
    if (!currentFile) return;

    setIsExporting(true);
    setExportComplete(false);

    try {
      const baseName = currentFile.metadata.name.replace(/\.[^/.]+$/, '');

      for (const exportId of selectedExports) {
        const option = exportOptions.find((o) => o.id === exportId);
        if (!option) continue;

        if (exportId === 'png') {
          await handleExportPNG();
          continue;
        }

        if (exportId === 'zip') {
          await handleExportZIP();
          continue;
        }

        if (exportId === 'pdf') {
          setExportStatus('Generating PDF report...');
          const chartSelectors = ['.echarts-for-react canvas', '.chart-container canvas'];
          await exportToPDF(
            `${baseName} Analytics Report`,
            summaryStats,
            qualityReport,
            correlationMatrix,
            chartSelectors,
            {
              title: `${baseName} Analytics Report`,
              subtitle: currentFile.metadata.name,
              author: 'DataInsight Analytics Tool',
              includeSummary: true,
              includeQuality: true,
              includeCorrelations: true,
              includeCharts: true,
            }
          );
          setExportStatus('PDF report generated');
          setTimeout(() => setExportStatus(''), 3000);
          continue;
        }

        const timestamp = new Date()
          .toISOString()
          .replace(/[-:]/g, '')
          .replace('T', '_')
          .slice(0, 15);
        const fileName = `DIAT_${baseName}_${timestamp}.${option.extension}`;

        let data: string | number[] | Uint8Array;
        let saveOptions;

        switch (exportId) {
          case 'xlsx':
            data = await exportToExcel(
              currentFile,
              summaryStats,
              qualityReport,
              correlationMatrix,
              { fileName: baseName }
            );
            saveOptions = {
              defaultPath: fileName,
              filters: [{ name: 'Excel Files', extensions: ['xlsx'] }],
            };
            break;

          case 'csv':
            if (summaryStats) {
              const csvRows = [
                'Metric,Value',
                `Total Rows,${summaryStats.totalRows}`,
                `Total Columns,${summaryStats.totalColumns}`,
                `Numeric Columns,${summaryStats.numericColumnsCount}`,
                `Text Columns,${summaryStats.textColumnsCount}`,
                `Date Columns,${summaryStats.dateColumnsCount}`,
                `Boolean Columns,${summaryStats.booleanColumnsCount}`,
                `Total Null Values,${summaryStats.totalNullValues}`,
                `Null Percentage,${summaryStats.nullPercentage.toFixed(2)}%`,
                `Duplicate Rows,${summaryStats.duplicateRowCount}`,
              ];
              data = csvRows.join('\n');
            } else {
              data = 'No data';
            }
            saveOptions = {
              defaultPath: fileName,
              filters: [{ name: 'CSV Files', extensions: ['csv'] }],
            };
            break;

          case 'json':
            const exportData = {
              metadata: currentFile.metadata,
              summary: summaryStats,
              quality: qualityReport,
              correlations: correlationMatrix,
              exportedAt: new Date().toISOString(),
            };
            data = JSON.stringify(exportData, null, 2);
            saveOptions = {
              defaultPath: fileName,
              filters: [{ name: 'JSON Files', extensions: ['json'] }],
            };
            break;

          default:
            continue;
        }

        if (saveOptions && data) {
          const result = await window.electronAPI.saveExport(saveOptions);
          if (!result.canceled && result.filePath) {
            const dataArray = typeof data === 'string' 
              ? Array.from(new TextEncoder().encode(data))
              : Array.from(data);
            await window.electronAPI.writeFile(result.filePath, dataArray);
          }
        }
      }

      setExportComplete(true);
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
    }
  }, [currentFile, selectedExports, summaryStats, qualityReport, correlationMatrix]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-card border rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-3">
            <Download className="w-5 h-5" />
            <h2 className="text-lg font-semibold">Export Analytics</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-auto max-h-[60vh]">
          <div className="flex gap-2 mb-4 border-b">
            <button
              onClick={() => setActiveTab('analytics')}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'analytics'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              Analytics Export
            </button>
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'dashboard'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 inline mr-2" />
              Dashboard Export
            </button>
          </div>

          {activeTab === 'analytics' ? (
            <div className="grid grid-cols-2 gap-4">
              {exportOptions.map((option) => (
                <button
                  key={option.id}
                  onClick={() => toggleExport(option.id)}
                  className={`
                    flex items-start gap-4 p-4 rounded-lg border-2 text-left transition-all
                    ${selectedExports.includes(option.id)
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50'
                    }
                  `}
                >
                  <div className={`
                    p-2 rounded-lg
                    ${selectedExports.includes(option.id) ? 'bg-primary text-primary-foreground' : 'bg-muted'}
                  `}>
                    {option.icon}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{option.name}</span>
                      {selectedExports.includes(option.id) && (
                        <CheckCircle className="w-4 h-4 text-primary" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {option.description}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Export charts and data to Excel with embedded visualizations that can be used as dashboards.
              </p>
              
              <div>
                <label className="text-sm font-medium block mb-2">Select Charts to Export:</label>
                <div className="flex flex-wrap gap-2">
                  {chartTypes.map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      onClick={() => toggleChartType(id)}
                      className={`flex items-center gap-2 px-3 py-2 rounded border text-sm transition-colors ${
                        selectedCharts.includes(id)
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border hover:bg-muted'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {label}
                      {selectedCharts.includes(id) && <CheckCircle className="w-3 h-3" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={handleExportDashboard}
                  disabled={rows.length === 0 || selectedCharts.length === 0}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                  <FileSpreadsheet className="w-5 h-5" />
                  Export to Excel Dashboard
                </button>
                <button
                  onClick={handleExportChartJSON}
                  disabled={rows.length === 0 || selectedCharts.length === 0}
                  className="flex items-center justify-center gap-2 px-4 py-3 border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
                >
                  <FileJson className="w-5 h-5" />
                  Export Chart Config
                </button>
              </div>

              <button
                onClick={handleImportJSON}
                className="flex items-center justify-center gap-2 px-4 py-2 border border-dashed border-border rounded-lg hover:bg-muted transition-colors w-full"
              >
                <Upload className="w-4 h-4" />
                Import Chart Configuration
              </button>

              {exportStatus && (
                <div className="p-3 bg-muted rounded-lg text-sm text-center">
                  {exportStatus}
                </div>
              )}

              <div className="p-3 bg-muted/50 rounded-lg">
                <h4 className="text-sm font-medium mb-2">Using in Excel:</h4>
                <ol className="text-xs text-muted-foreground space-y-1">
                  <li>1. Export opens Excel with chart data tables</li>
                  <li>2. Select data range → Insert → Charts</li>
                  <li>3. Create your custom dashboard layout</li>
                </ol>
              </div>
            </div>
          )}

          {activeTab === 'analytics' && selectedExports.length === 0 && (
            <p className="text-center text-muted-foreground mt-4">
              Select at least one export format
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 p-4 border-t bg-muted/50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium hover:bg-muted rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            disabled={selectedExports.length === 0 || isExporting}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Exporting...
              </>
            ) : exportComplete ? (
              <>
                <CheckCircle className="w-4 h-4" />
                Done!
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Export {selectedExports.length > 0 && `(${selectedExports.length})`}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
