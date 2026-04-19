import { useFileStore } from '@/store/fileStore';
import { useDataSourceStore } from '@/store/dataSourceStore';
import { useUIStore } from '@/store/uiStore';
import { Database, FileSpreadsheet, Globe, Circle } from 'lucide-react';

const tabLabels: Record<string, string> = {
  preview: 'Data Preview',
  query: 'Query Editor',
  summary: 'Summary',
  pivot: 'Pivot Table',
  columns: 'Columns',
  correlations: 'Correlations',
  quality: 'Data Quality',
  dashboard: 'Dashboard',
  statistics: 'Statistics',
  timeseries: 'Time Series',
  outliers: 'Outliers',
  clustering: 'Clustering',
  transform: 'Transform',
  report: 'Report',
  formula: 'Formula',
  connectors: 'Connectors',
  settings: 'Settings',
};

export function StatusBar() {
  const { currentFile, selectedSheet, loading, error } = useFileStore();
  const { getActiveDataSource } = useDataSourceStore();
  const { activeTab } = useUIStore();
  const activeDS = getActiveDataSource();

  if (error) {
    return (
      <div className="h-7 bg-destructive/10 border-t border-border px-4 flex items-center text-xs text-destructive">
        Error: {error}
      </div>
    );
  }

  const totalRows = currentFile
    ? currentFile.sheets.reduce((acc: number, sheet: { rowCount: number }) => acc + (sheet.rowCount || 0), 0)
    : 0;
  const totalCols = currentFile
    ? currentFile.sheets.reduce((acc: number, sheet: { colCount?: number }) => acc + (sheet.colCount || 0), 0)
    : 0;

  return (
    <div className="h-7 bg-card border-t border-border px-4 flex items-center justify-between text-[11px] text-muted-foreground">
      {/* Left: data source + file info */}
      <div className="flex items-center gap-3">
        {activeDS && (
          <div className="flex items-center gap-1.5">
            {activeDS.type === 'file' && <FileSpreadsheet className="w-3 h-3" />}
            {activeDS.type === 'database' && <Database className="w-3 h-3" />}
            {activeDS.type === 'api' && <Globe className="w-3 h-3" />}
            <span className="font-medium">{activeDS.name}</span>
          </div>
        )}
        {selectedSheet && currentFile && currentFile.sheets.length > 1 && (
          <>
            <span className="text-muted-foreground/40">/</span>
            <span>{selectedSheet}</span>
          </>
        )}
        {currentFile && (
          <>
            <span className="text-muted-foreground/30">|</span>
            <span>{totalRows.toLocaleString()} rows</span>
            <span className="text-muted-foreground/30">&middot;</span>
            <span>{totalCols} cols</span>
            <span className="text-muted-foreground/30">&middot;</span>
            <span>{currentFile.sheets.length} sheet{currentFile.sheets.length !== 1 ? 's' : ''}</span>
          </>
        )}
        {!currentFile && <span>No data loaded</span>}
      </div>

      {/* Right: active view + status */}
      <div className="flex items-center gap-3">
        {activeTab && tabLabels[activeTab] && (
          <span className="text-muted-foreground/60">{tabLabels[activeTab]}</span>
        )}
        <div className="flex items-center gap-1.5">
          <Circle className={`w-2 h-2 fill-current ${loading ? 'text-primary animate-pulse' : 'text-green-500'}`} />
          <span>{loading ? 'Processing...' : 'Ready'}</span>
        </div>
      </div>
    </div>
  );
}
