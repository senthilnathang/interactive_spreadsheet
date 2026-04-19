import React, { useState, useMemo } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  RefreshCw, 
  Maximize2,
  Settings,
  Filter
} from 'lucide-react';
import { ChartWrapper, ChartType } from '@/components/charts/ChartWrapper';
import { useDataModel } from '@/context/DataModelContext';
import type { DashboardItem, SavedDashboard } from '@/types/datasource.types';

interface DashboardViewProps {
  dashboard: SavedDashboard;
  onEdit?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

export function DashboardView({ dashboard, onEdit, isFullscreen, onToggleFullscreen }: DashboardViewProps) {
  const { dataModel } = useDataModel();
  const [filters, setFilters] = useState<Record<string, unknown>>({});
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  const filterColumns = useMemo(() => {
    if (!dataModel) return [];
    return dataModel.columns.filter(c => c.type === 'string' || c.type === 'date');
  }, [dataModel]);

  return (
    <div className={`flex flex-col h-full bg-slate-900 ${isFullscreen ? 'fixed inset-0 z-50' : ''}`}>
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700 bg-slate-800">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-semibold text-slate-200">{dashboard.name}</h2>
          {dashboard.description && (
            <span className="text-sm text-slate-400">{dashboard.description}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {filterColumns.length > 0 && (
            <div className="flex items-center gap-2 mr-4">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                className="px-3 py-1.5 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-200"
                onChange={(e) => {
                  if (e.target.value) {
                    setFilters({ ...filters, [filterColumns[0].name]: e.target.value });
                  }
                }}
              >
                <option value="">All</option>
                {dataModel?.data.map((row, idx) => {
                  const val = row[filterColumns[0].name];
                  return (
                    <option key={idx} value={String(val)}>
                      {String(val)}
                    </option>
                  );
                })}
              </select>
            </div>
          )}
          <button
            onClick={handleRefresh}
            className={`p-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors ${isRefreshing ? 'animate-spin' : ''}`}
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4 text-slate-300" />
          </button>
          {onToggleFullscreen && (
            <button
              onClick={onToggleFullscreen}
              className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            >
              <Maximize2 className="w-4 h-4 text-slate-300" />
            </button>
          )}
          {onEdit && (
            <button
              onClick={onEdit}
              className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
              title="Edit Dashboard"
            >
              <Settings className="w-4 h-4 text-slate-300" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6">
        {dashboard.layout.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400">
            <p>No widgets in this dashboard</p>
          </div>
        ) : (
          <div className="grid grid-cols-12 gap-4 auto-rows-[100px]">
            {dashboard.layout.items.map((item) => (
              <DashboardItemView
                key={item.id}
                item={item}
                filters={filters}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface DashboardItemViewProps {
  item: DashboardItem;
  filters: Record<string, unknown>;
}

function DashboardItemView({ item, filters }: DashboardItemViewProps) {
  const colSpanClass = item.w >= 9 ? 'col-span-12' : item.w >= 6 ? 'col-span-6' : 'col-span-3';
  const rowSpanClass = `row-span-${Math.min(item.h, 8)}`;

  return (
    <div className={`${colSpanClass} ${rowSpanClass} rounded-xl bg-slate-800 border border-slate-700 overflow-hidden`}>
      <div className="h-full">
        {item.type === 'chart' && (
          <ChartWrapper
            chartType={(item.config.chartType as ChartType) || 'bar'}
            config={item.config as any}
            height={item.h * 25 - 32}
          />
        )}
        {item.type === 'table' && (
          <DashboardTableView />
        )}
        {item.type === 'text' && (
          <div className="p-4 h-full flex items-center justify-center">
            <p className="text-slate-300 text-center">
              {(item.config.content as string) || 'Text widget'}
            </p>
          </div>
        )}
        {item.type === 'filter' && (
          <div className="p-4 h-full flex items-center">
            <FilterBadge />
          </div>
        )}
      </div>
    </div>
  );
}

function DashboardTableView() {
  const { dataModel } = useDataModel();
  
  if (!dataModel) {
    return (
      <div className="h-full flex items-center justify-center text-slate-400">
        No data loaded
      </div>
    );
  }

  const columns = dataModel.columns.slice(0, 6);
  const rows = dataModel.data.slice(0, 10);

  return (
    <div className="h-full overflow-auto">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-slate-700">
          <tr>
            {columns.map(col => (
              <th
                key={col.name}
                className="px-4 py-2 text-left font-medium text-slate-300 whitespace-nowrap"
              >
                {col.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={idx} className="border-t border-slate-700">
              {columns.map(col => (
                <td
                  key={col.name}
                  className="px-4 py-2 text-slate-400 whitespace-nowrap truncate max-w-[200px]"
                >
                  {row[col.name] === null ? (
                    <span className="text-slate-600 italic">null</span>
                  ) : typeof row[col.name] === 'object' ? (
                    JSON.stringify(row[col.name])
                  ) : (
                    String(row[col.name])
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {dataModel.rowCount > 10 && (
        <div className="px-4 py-2 text-sm text-slate-500 bg-slate-700/50">
          Showing 10 of {dataModel.rowCount} rows
        </div>
      )}
    </div>
  );
}

function FilterBadge() {
  return (
    <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-700 rounded-full text-sm text-slate-300">
      <Filter className="w-4 h-4" />
      Filter
    </span>
  );
}
