import React, { useState, useRef } from 'react';
import ReactECharts from 'echarts-for-react';
import {
  Layout,
  FileText,
  Image,
  Table,
  BarChart3,
  PieChart,
  LineChart,
  Download,
  Plus,
  Trash2,
  Move,
  Maximize2,
  Grid3x3,
  Columns,
} from 'lucide-react';
import { useAnalytics } from '@/hooks/useAnalytics';
import { useFileStore } from '@/store/fileStore';

type WidgetType = 'table' | 'bar' | 'line' | 'pie' | 'stat';

interface DashboardWidget {
  id: string;
  type: WidgetType;
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
  config: Record<string, unknown>;
}

interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  widgets: Omit<DashboardWidget, 'id'>[];
}

const templates: ReportTemplate[] = [
  {
    id: 'summary',
    name: 'Summary Report',
    description: 'Overview with key metrics and charts',
    widgets: [
      { type: 'stat', title: 'Total Rows', x: 0, y: 0, w: 3, h: 1, config: { metric: 'rows' } },
      { type: 'stat', title: 'Total Columns', x: 3, y: 0, w: 3, h: 1, config: { metric: 'columns' } },
      { type: 'stat', title: 'Data Quality', x: 6, y: 0, w: 3, h: 1, config: { metric: 'quality' } },
      { type: 'bar', title: 'Column Types', x: 0, y: 1, w: 6, h: 2, config: { chartType: 'bar' } },
      { type: 'pie', title: 'Type Distribution', x: 6, y: 1, w: 6, h: 2, config: { chartType: 'pie' } },
    ],
  },
  {
    id: 'analysis',
    name: 'Analysis Report',
    description: 'Detailed data analysis with tables',
    widgets: [
      { type: 'table', title: 'Data Preview', x: 0, y: 0, w: 12, h: 3, config: { limit: 20 } },
      { type: 'line', title: 'Numeric Trends', x: 0, y: 3, w: 6, h: 2, config: { chartType: 'line' } },
      { type: 'bar', title: 'Top Values', x: 6, y: 3, w: 6, h: 2, config: { chartType: 'bar' } },
    ],
  },
];

function generateId(): string {
  return Math.random().toString(36).substr(2, 9);
}

function downloadAsPNG(element: HTMLElement, filename: string) {
  const html2canvas = (window as unknown as { html2canvas?: (el: HTMLElement) => Promise<HTMLCanvasElement> }).html2canvas;
  
  if (html2canvas) {
    html2canvas(element).then(canvas => {
      const link = document.createElement('a');
      link.download = `${filename}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    });
  } else {
    alert('html2canvas not available. Using fallback...');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      canvas.width = element.offsetWidth;
      canvas.height = element.offsetHeight;
      const data = `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}">
        <foreignObject width="100%" height="100%">
          <div xmlns="http://www.w3.org/1999/xhtml">
            ${element.outerHTML}
          </div>
        </foreignObject>
      </svg>`;
      const blob = new Blob([data], { type: 'image/svg+xml' });
      const link = document.createElement('a');
      link.download = `${filename}.svg`;
      link.href = URL.createObjectURL(blob);
      link.click();
    }
  }
}

function exportToCSV(data: Record<string, unknown>[], filename: string) {
  if (data.length === 0) return;

  const headers = Object.keys(data[0]);
  const rows = data.map(row => headers.map(h => {
    const val = row[h];
    if (val === null || val === undefined) return '';
    if (typeof val === 'string' && val.includes(',')) return `"${val}"`;
    return String(val);
  }));

  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const link = document.createElement('a');
  link.download = `${filename}.csv`;
  link.href = URL.createObjectURL(blob);
  link.click();
}

export function ReportBuilder() {
  const { rows, columns, columnTypes, numericColumns, summaryStats, columnStats } = useAnalytics();
  const { currentFile } = useFileStore();
  const dashboardRef = useRef<HTMLDivElement>(null);

  const [widgets, setWidgets] = useState<DashboardWidget[]>([]);
  const [selectedWidget, setSelectedWidget] = useState<string | null>(null);
  const [layoutMode, setLayoutMode] = useState<'grid' | 'freeform'>('grid');

  const loadTemplate = (template: ReportTemplate) => {
    const newWidgets = template.widgets.map(w => ({ ...w, id: generateId() }));
    setWidgets(newWidgets);
  };

  const addWidget = (type: WidgetType) => {
    const newWidget: DashboardWidget = {
      id: generateId(),
      type,
      title: `New ${type}`,
      x: 0,
      y: widgets.length * 2,
      w: 6,
      h: 2,
      config: {},
    };
    setWidgets([...widgets, newWidget]);
  };

  const removeWidget = (id: string) => {
    setWidgets(widgets.filter(w => w.id !== id));
  };

  const updateWidget = (id: string, updates: Partial<DashboardWidget>) => {
    setWidgets(widgets.map(w => w.id === id ? { ...w, ...updates } : w));
  };

  const getWidgetContent = (widget: DashboardWidget) => {
    switch (widget.type) {
      case 'stat':
        const metric = widget.config.metric as string;
        let value = '';
        if (metric === 'rows' && summaryStats) value = summaryStats.totalRows.toLocaleString();
        else if (metric === 'columns' && summaryStats) value = summaryStats.totalColumns.toString();
        else if (metric === 'quality' && summaryStats) value = `${(100 - summaryStats.nullPercentage).toFixed(1)}%`;
        return (
          <div className="flex flex-col items-center justify-center h-full">
            <p className="text-4xl font-bold text-primary">{value}</p>
            <p className="text-muted-foreground">{widget.title}</p>
          </div>
        );

      case 'table':
        const limit = (widget.config.limit as number) || 10;
        const previewCols = columns.slice(0, 5);
        return (
          <div className="overflow-auto h-full">
            <table className="w-full text-xs">
              <thead className="bg-muted">
                <tr>
                  {previewCols.map(col => <th key={col} className="px-2 py-1">{col}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, limit).map((row, i) => (
                  <tr key={i}>
                    {previewCols.map(col => <td key={col} className="px-2 py-1">{String(row[col] ?? '')}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'bar':
        const barData = numericColumns.slice(0, 5).map(col => {
          const stats = columnStats[col];
          const value = stats && 'mean' in stats ? (stats as { mean: number }).mean : 0;
          return { name: col, value };
        });
        return (
          <ReactECharts
            option={{
              tooltip: { trigger: 'axis' },
              xAxis: { type: 'category', data: barData.map(d => d.name) },
              yAxis: { type: 'value' },
              series: [{ type: 'bar', data: barData.map(d => d.value) }],
            }}
            style={{ height: '100%' }}
            opts={{ renderer: 'canvas' }}
          />
        );

      case 'line':
        const lineData = numericColumns.slice(0, 2).map(col => ({
          name: col,
          data: rows.slice(0, 20).map((r, i) => [i, Number(r[col]) || 0]),
        }));
        return (
          <ReactECharts
            option={{
              tooltip: { trigger: 'axis' },
              legend: { data: lineData.map(d => d.name) },
              xAxis: { type: 'value' },
              yAxis: { type: 'value' },
              series: lineData.map(d => ({ name: d.name, type: 'line', data: d.data, smooth: true })),
            }}
            style={{ height: '100%' }}
            opts={{ renderer: 'canvas' }}
          />
        );

      case 'pie':
        const pieData = Object.entries(columnTypes)
          .filter(([_, type]) => type !== 'empty')
          .map(([name, type]) => ({ name, value: 1 }));
        return (
          <ReactECharts
            option={{
              tooltip: { trigger: 'item' },
              series: [{ type: 'pie', radius: '70%', data: pieData }],
            }}
            style={{ height: '100%' }}
            opts={{ renderer: 'canvas' }}
          />
        );

      default:
        return null;
    }
  };

  const exportDashboard = (format: 'png' | 'csv') => {
    if (format === 'png' && dashboardRef.current) {
      downloadAsPNG(dashboardRef.current, currentFile?.metadata.name || 'dashboard');
    } else if (format === 'csv') {
      exportToCSV(rows, currentFile?.metadata.name || 'data');
    }
  };

  return (
    <div className="flex h-full">
      <div className="w-64 border-r bg-card p-4 overflow-auto">
        <h2 className="text-lg font-semibold mb-4">Report Builder</h2>

        <div className="mb-6">
          <h3 className="text-sm font-medium mb-2">Templates</h3>
          <div className="space-y-2">
            {templates.map(t => (
              <button
                key={t.id}
                onClick={() => loadTemplate(t)}
                className="w-full text-left p-3 border rounded-lg hover:border-primary transition-colors"
              >
                <p className="font-medium text-sm">{t.name}</p>
                <p className="text-xs text-muted-foreground">{t.description}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="mb-6">
          <h3 className="text-sm font-medium mb-2">Add Widget</h3>
          <div className="grid grid-cols-2 gap-2">
            {[
              { type: 'stat' as WidgetType, icon: <BarChart3 className="w-4 h-4" />, label: 'Stat' },
              { type: 'table' as WidgetType, icon: <Table className="w-4 h-4" />, label: 'Table' },
              { type: 'bar' as WidgetType, icon: <BarChart3 className="w-4 h-4" />, label: 'Bar' },
              { type: 'line' as WidgetType, icon: <LineChart className="w-4 h-4" />, label: 'Line' },
              { type: 'pie' as WidgetType, icon: <PieChart className="w-4 h-4" />, label: 'Pie' },
            ].map(w => (
              <button
                key={w.type}
                onClick={() => addWidget(w.type)}
                className="flex flex-col items-center gap-1 p-3 border rounded-lg hover:border-primary transition-colors"
              >
                {w.icon}
                <span className="text-xs">{w.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mb-6">
          <h3 className="text-sm font-medium mb-2">Layout Mode</h3>
          <div className="flex gap-2">
            <button
              onClick={() => setLayoutMode('grid')}
              className={`flex-1 flex items-center justify-center gap-2 p-2 rounded-lg ${layoutMode === 'grid' ? 'bg-primary text-primary-foreground' : 'border'}`}
            >
              <Grid3x3 className="w-4 h-4" />
              <span className="text-xs">Grid</span>
            </button>
            <button
              onClick={() => setLayoutMode('freeform')}
              className={`flex-1 flex items-center justify-center gap-2 p-2 rounded-lg ${layoutMode === 'freeform' ? 'bg-primary text-primary-foreground' : 'border'}`}
            >
              <Move className="w-4 h-4" />
              <span className="text-xs">Free</span>
            </button>
          </div>
        </div>

        <div className="mb-6">
          <h3 className="text-sm font-medium mb-2">Export</h3>
          <div className="space-y-2">
            <button
              onClick={() => exportDashboard('png')}
              disabled={widgets.length === 0}
              className="w-full flex items-center justify-center gap-2 p-2 border rounded-lg hover:bg-muted disabled:opacity-50"
            >
              <Image className="w-4 h-4" />
              <span className="text-sm">Export as PNG</span>
            </button>
            <button
              onClick={() => exportDashboard('csv')}
              disabled={rows.length === 0}
              className="w-full flex items-center justify-center gap-2 p-2 border rounded-lg hover:bg-muted disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span className="text-sm">Export as CSV</span>
            </button>
          </div>
        </div>

        {widgets.length > 0 && (
          <div className="border-t pt-4">
            <h3 className="text-sm font-medium mb-2">Widgets ({widgets.length})</h3>
            <div className="space-y-2">
              {widgets.map(w => (
                <div
                  key={w.id}
                  onClick={() => setSelectedWidget(w.id)}
                  className={`p-2 border rounded-lg cursor-pointer ${selectedWidget === w.id ? 'border-primary bg-primary/10' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm truncate">{w.title}</span>
                    <button
                      onClick={(e) => { e.stopPropagation(); removeWidget(w.id); }}
                      className="text-red-500 hover:bg-red-50 rounded p-1"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="border-b bg-card p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Layout className="w-5 h-5" />
            <input
              type="text"
              defaultValue={`${currentFile?.metadata.name || 'Dashboard'} Report`}
              className="text-lg font-medium bg-transparent border-none focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              {widgets.length} widget{widgets.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        <div
          ref={dashboardRef}
          className="flex-1 overflow-auto p-6 bg-muted/30"
          style={{ minHeight: 600 }}
        >
          {widgets.length > 0 ? (
            <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(12, 1fr)' }}>
              {widgets.map(widget => (
                <div
                  key={widget.id}
                  className={`bg-card border rounded-lg overflow-hidden ${selectedWidget === widget.id ? 'ring-2 ring-primary' : ''}`}
                  style={{
                    gridColumn: `span ${Math.min(widget.w, 12)}`,
                    gridRow: `span ${widget.h}`,
                  }}
                  onClick={() => setSelectedWidget(widget.id)}
                >
                  <div className="px-4 py-2 border-b bg-muted/50 flex items-center justify-between">
                    <span className="text-sm font-medium">{widget.title}</span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          updateWidget(widget.id, { w: Math.min(widget.w + 1, 12) });
                        }}
                        className="p-1 hover:bg-muted rounded"
                      >
                        <Maximize2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="p-4 h-[calc(100%-40px)]">
                    {getWidgetContent(widget)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
              <Layout className="w-16 h-16 mb-4 opacity-30" />
              <p className="text-lg">Create a dashboard</p>
              <p className="text-sm mt-1">Select a template or add widgets manually</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
