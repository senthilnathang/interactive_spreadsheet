import { useState, useCallback, useMemo, Suspense, lazy } from 'react';
import {
  Filter,
  Calculator,
  Paintbrush,
  Table,
  Download,
  ChevronDown,
  X,
  PanelLeftClose,
  PanelLeft,
} from 'lucide-react';
import { useAnalytics } from '@/hooks/useAnalytics';
import { useFileStore } from '@/store/fileStore';
import { EnhancedFilter } from './EnhancedFilter';
import { ConditionalFormatting } from './ConditionalFormatting';
import { CalculatedFields } from './CalculatedFields';

const DataPreview = lazy(() => import('@/components/analytics/DataPreview').then(m => ({ default: m.DataPreview })));
const SummaryStats = lazy(() => import('@/components/analytics/SummaryStats').then(m => ({ default: m.SummaryStats })));

interface EnhancedToolbarProps {
  className?: string;
}

type ActivePanel = 'filter' | 'format' | 'calculated' | null;

export function EnhancedToolbar({ className }: EnhancedToolbarProps) {
  const { rows, columns, columnTypes } = useAnalytics();
  const { currentFile } = useFileStore();
  const [showPanel, setShowPanel] = useState(false);
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  const togglePanel = useCallback((panel: ActivePanel) => {
    setActivePanel(prev => prev === panel ? null : panel);
    setShowPanel(true);
  }, []);

  const panels = [
    { id: 'filter' as const, label: 'Filter', icon: Filter },
    { id: 'format' as const, label: 'Format', icon: Paintbrush },
    { id: 'calculated' as const, label: 'Calculated', icon: Calculator },
  ];

  if (!currentFile) return null;

  return (
    <div className={`bg-card border-b ${className}`}>
      <div className="flex items-center justify-between px-4 py-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowPanel(!showPanel)}
            className="p-2 hover:bg-muted rounded-lg md:hidden"
          >
            {showPanel ? <PanelLeftClose className="w-5 h-5" /> : <PanelLeft className="w-5 h-5" />}
          </button>
          
          <div className="hidden md:flex items-center gap-1">
            {panels.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => togglePanel(id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                  activePanel === id
                    ? 'bg-primary text-primary-foreground'
                    : 'hover:bg-muted'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>

          <div className="md:hidden relative">
            <button
              onClick={() => setShowMobileMenu(!showMobileMenu)}
              className="flex items-center gap-1 px-3 py-1.5 border rounded-lg text-sm"
            >
              Tools
              <ChevronDown className="w-4 h-4" />
            </button>
            
            {showMobileMenu && (
              <div className="absolute top-full left-0 mt-1 w-48 bg-card border rounded-lg shadow-lg z-50 py-1">
                {panels.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => {
                      togglePanel(id);
                      setShowMobileMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-muted"
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="text-sm text-muted-foreground">
          {rows.length.toLocaleString()} rows • {columns.length} columns
        </div>
      </div>

      <div className="flex">
        {showPanel && (
          <div className="w-full md:w-96 border-r bg-card overflow-auto max-h-[60vh] md:max-h-none">
            <div className="p-4 border-b flex items-center justify-between">
              <span className="font-medium">
                {activePanel === 'filter' && 'Filter Data'}
                {activePanel === 'format' && 'Conditional Formatting'}
                {activePanel === 'calculated' && 'Calculated Fields'}
              </span>
              <button
                onClick={() => {
                  setShowPanel(false);
                  setActivePanel(null);
                }}
                className="p-1 hover:bg-muted rounded md:hidden"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="p-4">
              {activePanel === 'filter' && (
                <EnhancedFilter
                  columns={columns}
                  columnTypes={columnTypes}
                  data={rows}
                />
              )}
              {activePanel === 'format' && (
                <ConditionalFormatting
                  columns={columns}
                  data={rows}
                />
              )}
              {activePanel === 'calculated' && (
                <CalculatedFields
                  columns={columns}
                  data={rows}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
