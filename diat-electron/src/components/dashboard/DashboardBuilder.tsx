import React, { useState, useCallback, useMemo } from 'react';
import { 
  Plus, 
  Trash2, 
  GripVertical, 
  Settings,
  Download,
  BarChart3,
  PieChart,
  LineChart,
  Activity,
  LayoutGrid,
  X
} from 'lucide-react';
import { ChartWrapper, ChartType } from '@/components/charts/ChartWrapper';
import { useResponsive } from '@/hooks/useResponsive';
import type { DashboardItem, DashboardLayout, SavedDashboard } from '@/types/datasource.types';
import { useDataSourceStore } from '@/store/dataSourceStore';

interface DashboardBuilderProps {
  dashboardId?: string;
  onSave?: (dashboard: SavedDashboard) => void;
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
}

export function DashboardBuilder({ dashboardId, onSave }: DashboardBuilderProps) {
  const { savedDashboards, addSavedDashboard, updateSavedDashboard } = useDataSourceStore();
  const { isMobile } = useResponsive();
  const [items, setItems] = useState<DashboardItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [dashboardName, setDashboardName] = useState('Untitled Dashboard');
  const [showAddMenu, setShowAddMenu] = useState(false);

  const existingDashboard = useMemo(() => {
    if (!dashboardId) return null;
    return savedDashboards.find(d => d.id === dashboardId);
  }, [dashboardId, savedDashboards]);

  React.useEffect(() => {
    if (existingDashboard) {
      setItems(existingDashboard.layout.items);
      setDashboardName(existingDashboard.name);
    }
  }, [existingDashboard]);

  const handleAddItem = useCallback((type: DashboardItem['type'], chartType?: ChartType) => {
    const newItem: DashboardItem = {
      id: generateId(),
      type,
      x: 0,
      y: items.length * 2,
      w: type === 'filter' ? 3 : 6,
      h: type === 'chart' ? 4 : type === 'table' ? 6 : 2,
      config: chartType ? { chartType } : {},
    };
    setItems(prev => [...prev, newItem]);
    setSelectedItem(newItem.id);
    setShowAddMenu(false);
  }, [items.length]);

  const handleRemoveItem = useCallback((id: string) => {
    setItems(prev => prev.filter(item => item.id !== id));
    if (selectedItem === id) setSelectedItem(null);
  }, [selectedItem]);

  const handleUpdateItem = useCallback((id: string, updates: Partial<DashboardItem>) => {
    setItems(prev => prev.map(item => 
      item.id === id ? { ...item, ...updates } : item
    ));
  }, []);

  const handleSave = useCallback(() => {
    const dashboard: SavedDashboard = {
      id: dashboardId || generateId(),
      name: dashboardName,
      description: '',
      dataSourceId: '',
      layout: { items },
      createdAt: existingDashboard?.createdAt || Date.now(),
      updatedAt: Date.now(),
    };

    if (existingDashboard) {
      updateSavedDashboard(dashboard.id, dashboard);
    } else {
      addSavedDashboard(dashboard);
    }
    onSave?.(dashboard);
  }, [dashboardName, items, existingDashboard, dashboardId, onSave, addSavedDashboard, updateSavedDashboard]);

  const handleExport = useCallback(() => {
    const layout = { items };
    const json = JSON.stringify(layout, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${dashboardName.replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [dashboardName, items]);

  const chartTypes: { type: ChartType; icon: React.ReactNode; label: string }[] = [
    { type: 'bar', icon: <BarChart3 className="w-4 h-4" />, label: 'Bar Chart' },
    { type: 'line', icon: <LineChart className="w-4 h-4" />, label: 'Line Chart' },
    { type: 'pie', icon: <PieChart className="w-4 h-4" />, label: 'Pie Chart' },
    { type: 'donut', icon: <PieChart className="w-4 h-4" />, label: 'Donut Chart' },
    { type: 'area', icon: <Activity className="w-4 h-4" />, label: 'Area Chart' },
    { type: 'scatter', icon: <LayoutGrid className="w-4 h-4" />, label: 'Scatter Plot' },
  ];

  return (
    <div className="flex flex-col h-full bg-slate-900">
      <div className={`flex items-center justify-between px-2 sm:px-4 py-2 sm:py-3 border-b border-slate-700 bg-slate-800 ${isMobile ? 'flex-wrap gap-2' : ''}`}>
        <div className="flex items-center gap-2 sm:gap-3">
          <input
            type="text"
            value={dashboardName}
            onChange={(e) => setDashboardName(e.target.value)}
            className="bg-transparent border-none text-base sm:text-lg font-semibold text-slate-200 focus:outline-none max-w-[150px] sm:max-w-none"
            placeholder="Dashboard Name"
          />
          {isEditing && (
            <span className="px-2 py-0.5 text-xs bg-yellow-500/20 text-yellow-400 rounded hidden sm:inline">
              Editing
            </span>
          )}
        </div>
        <div className={`flex items-center gap-1 sm:gap-2 ${isMobile ? 'w-full justify-end' : ''}`}>
          <button
            onClick={() => setShowAddMenu(!showAddMenu)}
            className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors text-sm"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Widget</span>
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 bg-slate-700 text-slate-200 rounded-lg hover:bg-slate-600 transition-colors text-sm"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Export</span>
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 bg-green-600 text-white rounded-lg hover:bg-green-500 transition-colors text-sm"
          >
            <span className="hidden sm:inline">Save</span>
            <span className="sm:hidden">Save</span>
          </button>
        </div>
      </div>

      {showAddMenu && (
        <div className="absolute right-2 sm:right-4 top-20 sm:top-16 z-10 bg-slate-800 border border-slate-700 rounded-xl shadow-xl p-2 min-w-[180px] sm:min-w-[200px]">
          <div className="flex items-center justify-between p-2 text-sm font-medium text-slate-400 border-b border-slate-700">
            <span>Add Chart</span>
            <button onClick={() => setShowAddMenu(false)} className="p-1 hover:bg-slate-700 rounded">
              <X className="w-4 h-4" />
            </button>
          </div>
          {chartTypes.map((chart) => (
            <button
              key={chart.type}
              onClick={() => handleAddItem('chart', chart.type)}
              className="flex items-center gap-3 w-full px-3 py-2 text-slate-200 hover:bg-slate-700 rounded-lg transition-colors text-sm"
            >
              {chart.icon}
              <span>{chart.label}</span>
            </button>
          ))}
          <div className="p-2 text-sm font-medium text-slate-400 border-t border-slate-700 mt-2">
            Other
          </div>
          <button
            onClick={() => handleAddItem('table')}
            className="flex items-center gap-3 w-full px-3 py-2 text-slate-200 hover:bg-slate-700 rounded-lg transition-colors text-sm"
          >
            <LayoutGrid className="w-4 h-4" />
            Data Table
          </button>
          <button
            onClick={() => handleAddItem('text')}
            className="flex items-center gap-3 w-full px-3 py-2 text-slate-200 hover:bg-slate-700 rounded-lg transition-colors text-sm"
          >
            <Settings className="w-4 h-4" />
            Text Block
          </button>
        </div>
      )}

      <div className="flex-1 overflow-auto p-2 sm:p-4 md:p-6">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400">
            <LayoutGrid className={`${isMobile ? 'w-12 h-12' : 'w-16 h-16'} mb-3 sm:mb-4 opacity-30`} />
            <p className={`${isMobile ? 'text-base' : 'text-lg'} mb-1 sm:mb-2`}>No widgets yet</p>
            <p className="text-xs sm:text-sm">Click "Add Widget" to add charts</p>
          </div>
        ) : (
          <div className={`grid gap-2 sm:gap-3 md:gap-4 ${isMobile ? 'grid-cols-1' : 'grid-cols-2 md:grid-cols-12'} auto-rows-[150px] sm:auto-rows-[100px]`}>
            {items.map((item) => (
              <div
                key={item.id}
                className={`
                  relative rounded-lg sm:rounded-xl border transition-all
                  ${selectedItem === item.id 
                    ? 'border-primary ring-2 ring-primary/20' 
                    : 'border-slate-700 hover:border-slate-600'
                  }
                  ${isMobile ? 'min-h-[200px]' : ''}
                  ${item.type === 'chart' ? (isMobile ? '' : 'md:col-span-6 md:row-span-4') : ''}
                  ${item.type === 'table' ? (isMobile ? '' : 'md:col-span-12 md:row-span-6') : ''}
                  ${item.type === 'text' ? (isMobile ? '' : 'md:col-span-6 md:row-span-2') : ''}
                  ${item.type === 'filter' ? (isMobile ? '' : 'md:col-span-3 md:row-span-1') : ''}
                `}
                onClick={() => setSelectedItem(item.id)}
              >
                <div className="absolute top-1 right-1 sm:top-2 sm:right-2 z-10 flex gap-1 opacity-0 hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsEditing(true);
                    }}
                    className="p-1 sm:p-1.5 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
                    title="Edit"
                  >
                    <Settings className="w-3 h-3 sm:w-4 sm:h-4 text-slate-300" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveItem(item.id);
                    }}
                    className="p-1 sm:p-1.5 bg-red-500/20 hover:bg-red-500/40 rounded-lg transition-colors"
                    title="Remove"
                  >
                    <Trash2 className="w-3 h-3 sm:w-4 sm:h-4 text-red-400" />
                  </button>
                </div>
                <div className="h-full p-2 sm:p-4">
                  {item.type === 'chart' && (
                    <ChartWrapper
                      chartType={(item.config.chartType as ChartType) || 'bar'}
                      config={item.config as any}
                      height={isMobile ? 180 : item.h * 25 - 32}
                    />
                  )}
                  {item.type === 'table' && <DashboardTable />}
                  {item.type === 'text' && (
                    <div className="h-full flex items-center justify-center text-slate-400">
                      <textarea
                        className="w-full h-full bg-transparent border-none resize-none text-center text-slate-300 focus:outline-none text-sm"
                        placeholder="Enter text..."
                        defaultValue={item.config.content as string || ''}
                        onBlur={(e) => handleUpdateItem(item.id, { 
                          config: { ...item.config, content: e.target.value } 
                        })}
                      />
                    </div>
                  )}
                  {item.type === 'filter' && <FilterWidget />}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function DashboardTable() {
  return (
    <div className="h-full overflow-auto bg-slate-800 rounded-lg border border-slate-700">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-slate-700">
          <tr>
            <th className="px-4 py-2 text-left font-medium text-slate-300">Column</th>
            <th className="px-4 py-2 text-left font-medium text-slate-300">Type</th>
            <th className="px-4 py-2 text-right font-medium text-slate-300">Count</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-t border-slate-700">
            <td className="px-4 py-2 text-slate-400">No data</td>
            <td className="px-4 py-2 text-slate-500">-</td>
            <td className="px-4 py-2 text-slate-500 text-right">-</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function FilterWidget() {
  return (
    <div className="h-full flex items-center gap-2">
      <select className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 text-sm">
        <option>Select filter...</option>
      </select>
      <button className="px-3 py-2 bg-primary text-white rounded-lg text-sm">
        Apply
      </button>
    </div>
  );
}
