import { useEffect, useState, lazy, Suspense, useCallback, useMemo } from 'react';
import { TopBar } from '@/components/layout/TopBar';
import { Sidebar } from '@/components/layout/Sidebar';
import { StatusBar } from '@/components/layout/StatusBar';
// FileDropZone removed - DataSourceSelector handles initial data loading flow
import { FileMetaCard } from '@/components/file/FileMetaCard';
import { SheetSelector } from '@/components/file/SheetSelector';
import { ExportModal } from '@/components/export/ExportModal';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { ToastContainer, useToast } from '@/components/ui/Toast';
import { KeyboardShortcutsModal } from '@/components/ui/KeyboardShortcuts';
import { CommandPalette } from '@/components/ui/CommandPalette';
import { useUIStore } from '@/store/uiStore';
import { useFileStore } from '@/store/fileStore';
import { useFileParser } from '@/hooks/useFileParser';
import { useDataSourceStore } from '@/store/dataSourceStore';
import { useAuthStore } from '@/store/authStore';
import { DataSourceSelector } from '@/components/datasource/DataSourceSelector';
import { DataModelProvider } from '@/context/DataModelContext';
import { DashboardBuilder, DashboardView } from '@/components/dashboard';
import { AuthModal, ProfilePanel } from '@/components/auth';
import type { KeyboardShortcut } from '@/types/keyboard.types';

const DataPreview = lazy(() => import('@/components/analytics/DataPreview').then(m => ({ default: m.DataPreview })));
const SummaryStats = lazy(() => import('@/components/analytics/SummaryStats').then(m => ({ default: m.SummaryStats })));
const ColumnAnalytics = lazy(() => import('@/components/analytics/ColumnAnalytics').then(m => ({ default: m.ColumnAnalytics })));
const CorrelationMatrix = lazy(() => import('@/components/analytics/CorrelationMatrix').then(m => ({ default: m.CorrelationMatrix })));
const DataQuality = lazy(() => import('@/components/analytics/DataQuality').then(m => ({ default: m.DataQuality })));
const PivotTable = lazy(() => import('@/components/analytics/PivotTable').then(m => ({ default: m.PivotTable })));
const SettingsPanel = lazy(() => import('@/components/settings/SettingsPanel').then(m => ({ default: m.SettingsPanel })));
const StatisticalTests = lazy(() => import('@/components/analytics/StatisticalTests').then(m => ({ default: m.StatisticalTests })));
const TimeSeriesAnalysis = lazy(() => import('@/components/analytics/TimeSeriesAnalysis').then(m => ({ default: m.TimeSeriesAnalysis })));
const OutlierDetection = lazy(() => import('@/components/analytics/OutlierDetection').then(m => ({ default: m.OutlierDetection })));
const DataClustering = lazy(() => import('@/components/analytics/DataClustering').then(m => ({ default: m.DataClustering })));
const DataTransformations = lazy(() => import('@/components/analytics/DataTransformations').then(m => ({ default: m.DataTransformations })));
const ReportBuilder = lazy(() => import('@/components/analytics/ReportBuilder').then(m => ({ default: m.ReportBuilder })));
const FormulaEngine = lazy(() => import('@/components/analytics/FormulaEngine').then(m => ({ default: m.FormulaEngine })));
const DataConnectors = lazy(() => import('@/components/analytics/DataConnectors').then(m => ({ default: m.DataConnectors })));
const QueryEditor = lazy(() => import('@/components/analytics/QueryEditor').then(m => ({ default: m.QueryEditor })));

function LoadingFallback() {
  return (
    <div className="flex items-center justify-center h-full">
      <div className="flex flex-col items-center gap-4">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-muted-foreground">Loading...</p>
      </div>
    </div>
  );
}

function FileHeader() {
  const { currentFile, selectedSheet, setSelectedSheet } = useFileStore();

  if (!currentFile) return null;

  const totalRows = currentFile.sheets.reduce((acc, s) => acc + (s.rowCount || 0), 0);
  const totalCols = currentFile.sheets.reduce((acc, s) => acc + (s.colCount || 0), 0);

  return (
    <div className="border-b bg-card p-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 flex-1">
          <FileMetaCard
            metadata={currentFile.metadata}
            totalRows={totalRows}
            totalCols={totalCols}
          />
        </div>
        <SheetSelector
          sheets={currentFile.metadata.sheets}
          selectedSheet={selectedSheet}
          onSheetSelect={setSelectedSheet}
        />
      </div>
    </div>
  );
}

export default function App() {
  const { activeTab, setActiveTab } = useUIStore();
  const { currentFile } = useFileStore();
  const { openFileDialog } = useFileParser();
  const { activeDataSourceId, getActiveDataSource, savedDashboards, dataLoaded, setDataLoaded } = useDataSourceStore();
  const { isAuthenticated } = useAuthStore();
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [selectedDashboardId, setSelectedDashboardId] = useState<string | null>(null);
  const [isDashboardEditMode, setIsDashboardEditMode] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showProfilePanel, setShowProfilePanel] = useState(false);
  const { toasts, removeToast } = useToast();

  const activeDataSource = getActiveDataSource();
  
  // Show data source selector only if data hasn't been loaded
  const showDataSourceSelector = !dataLoaded;

  const handleDataSourceLoaded = useCallback(() => {
    console.log('[App] handleDataSourceLoaded called - switching to main view');
    setDataLoaded(true);
    setActiveTab('preview');
  }, [setDataLoaded, setActiveTab]);

  const handleNewDataSource = useCallback(() => {
    setDataLoaded(false);
  }, [setDataLoaded]);

  const shortcuts = useMemo<KeyboardShortcut[]>(() => [
    { id: 'open-file', key: 'o', modifiers: ['ctrl'], description: 'Open file', category: 'actions', action: openFileDialog },
    { id: 'export-modal', key: 'e', modifiers: ['ctrl'], description: 'Open export modal', category: 'export', action: () => { if (currentFile) { setActiveTab('export'); setExportModalOpen(true); } } },
    { id: 'settings', key: ',', modifiers: ['ctrl'], description: 'Go to settings', category: 'navigation', action: () => setActiveTab('settings') },
    { id: 'preview', key: '1', modifiers: ['ctrl'], description: 'Go to Data Preview', category: 'navigation', action: () => setActiveTab('preview') },
    { id: 'summary', key: '2', modifiers: ['ctrl'], description: 'Go to Summary Stats', category: 'navigation', action: () => setActiveTab('summary') },
    { id: 'pivot', key: '3', modifiers: ['ctrl'], description: 'Go to Pivot Table', category: 'navigation', action: () => setActiveTab('pivot') },
    { id: 'columns', key: '4', modifiers: ['ctrl'], description: 'Go to Column Analytics', category: 'navigation', action: () => setActiveTab('columns') },
    { id: 'correlations', key: '5', modifiers: ['ctrl'], description: 'Go to Correlations', category: 'navigation', action: () => setActiveTab('correlations') },
    { id: 'quality', key: '6', modifiers: ['ctrl'], description: 'Go to Data Quality', category: 'navigation', action: () => setActiveTab('quality') },
    { id: 'dashboard', key: '7', modifiers: ['ctrl'], description: 'Go to Dashboard', category: 'navigation', action: () => setActiveTab('dashboard') },
    { id: 'shortcuts-help', key: '?', modifiers: [], description: 'Show keyboard shortcuts', category: 'actions', action: () => setShowShortcuts(true) },
    { id: 'command-palette', key: 'k', modifiers: ['ctrl'], description: 'Open command palette', category: 'actions', action: () => setCommandPaletteOpen(true) },
  ], [currentFile, openFileDialog, setActiveTab]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInputField = 
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable;

      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey && !isInputField) {
        e.preventDefault();
        setShowShortcuts(true);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !isInputField) {
        e.preventDefault();
        setCommandPaletteOpen(true);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !isInputField) {
        switch (e.key.toLowerCase()) {
          case 'o':
            e.preventDefault();
            openFileDialog();
            break;
          case 'e':
            e.preventDefault();
            if (currentFile) {
              setActiveTab('export');
              setExportModalOpen(true);
            }
            break;
          case ',':
            e.preventDefault();
            setActiveTab('settings');
            break;
          case '1':
            e.preventDefault();
            setActiveTab('preview');
            break;
          case '2':
            e.preventDefault();
            setActiveTab('summary');
            break;
          case '3':
            e.preventDefault();
            setActiveTab('pivot');
            break;
          case '4':
            e.preventDefault();
            setActiveTab('columns');
            break;
          case '5':
            e.preventDefault();
            setActiveTab('correlations');
            break;
          case '6':
            e.preventDefault();
            setActiveTab('quality');
            break;
          case '7':
            e.preventDefault();
            setActiveTab('dashboard');
            break;
        }
      }
      
      if (e.key === 'Escape') {
        setShowShortcuts(false);
        setExportModalOpen(false);
        setCommandPaletteOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentFile, openFileDialog, setActiveTab]);

  useEffect(() => {
    if (window.electronAPI?.onFileFromCLI) {
      const callback = () => {
        openFileDialog().catch(err => console.error('CLI file open failed:', err));
      };
      window.electronAPI.onFileFromCLI(callback);
    }
  }, [openFileDialog]);

  const renderContent = () => {
    if (!currentFile) {
      return (
        <div className="flex-1 flex items-center justify-center text-muted-foreground">
          <div className="text-center">
            <p className="text-lg font-medium mb-1">No data loaded</p>
            <p className="text-sm">Click <strong>+ New</strong> to connect a data source.</p>
          </div>
        </div>
      );
    }

    switch (activeTab) {
      case 'preview':
        return (
          <Suspense fallback={<LoadingFallback />}>
            <div className="flex-1 overflow-hidden">
              <DataPreview />
            </div>
          </Suspense>
        );
      case 'summary':
        return (
          <Suspense fallback={<LoadingFallback />}>
            <div className="flex-1 overflow-auto">
              <SummaryStats />
            </div>
          </Suspense>
        );
      case 'pivot':
        return (
          <Suspense fallback={<LoadingFallback />}>
            <div className="flex-1 overflow-hidden">
              <PivotTable />
            </div>
          </Suspense>
        );
      case 'columns':
        return (
          <Suspense fallback={<LoadingFallback />}>
            <div className="flex-1 overflow-hidden">
              <ColumnAnalytics />
            </div>
          </Suspense>
        );
      case 'correlations':
        return (
          <Suspense fallback={<LoadingFallback />}>
            <div className="flex-1 overflow-hidden">
              <CorrelationMatrix />
            </div>
          </Suspense>
        );
      case 'statistics':
        return (
          <Suspense fallback={<LoadingFallback />}>
            <div className="flex-1 overflow-hidden">
              <StatisticalTests />
            </div>
          </Suspense>
        );
      case 'timeseries':
        return (
          <Suspense fallback={<LoadingFallback />}>
            <div className="flex-1 overflow-hidden">
              <TimeSeriesAnalysis />
            </div>
          </Suspense>
        );
      case 'outliers':
        return (
          <Suspense fallback={<LoadingFallback />}>
            <div className="flex-1 overflow-hidden">
              <OutlierDetection />
            </div>
          </Suspense>
        );
      case 'clustering':
        return (
          <Suspense fallback={<LoadingFallback />}>
            <div className="flex-1 overflow-hidden">
              <DataClustering />
            </div>
          </Suspense>
        );
      case 'quality':
        return (
          <Suspense fallback={<LoadingFallback />}>
            <div className="flex-1 overflow-hidden">
              <DataQuality />
            </div>
          </Suspense>
        );
      case 'transform':
        return (
          <Suspense fallback={<LoadingFallback />}>
            <div className="flex-1 overflow-hidden">
              <DataTransformations />
            </div>
          </Suspense>
        );
      case 'report':
        return (
          <Suspense fallback={<LoadingFallback />}>
            <div className="flex-1 overflow-hidden">
              <ReportBuilder />
            </div>
          </Suspense>
        );
      case 'formula':
        return (
          <Suspense fallback={<LoadingFallback />}>
            <div className="flex-1 overflow-hidden">
              <FormulaEngine />
            </div>
          </Suspense>
        );
      case 'connectors':
        return (
          <Suspense fallback={<LoadingFallback />}>
            <div className="flex-1 overflow-hidden">
              <DataConnectors />
            </div>
          </Suspense>
        );
      case 'query':
        return (
          <Suspense fallback={<LoadingFallback />}>
            <div className="flex-1 overflow-hidden">
              <QueryEditor />
            </div>
          </Suspense>
        );
      case 'dashboard':
        if (selectedDashboardId && !isDashboardEditMode) {
          const dashboard = savedDashboards.find(d => d.id === selectedDashboardId);
          if (dashboard) {
            return (
              <div className="flex-1 overflow-hidden">
                <DashboardView
                  dashboard={dashboard}
                  onEdit={() => setIsDashboardEditMode(true)}
                />
              </div>
            );
          }
        }
        return (
          <div className="flex-1 overflow-hidden">
            <DashboardBuilder
              dashboardId={isDashboardEditMode ? selectedDashboardId || undefined : undefined}
              onSave={(dash) => {
                setSelectedDashboardId(dash.id);
                setIsDashboardEditMode(false);
              }}
            />
          </div>
        );
      case 'export':
        return (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <h2 className="text-2xl font-semibold mb-2">Export</h2>
              <button
                onClick={() => setExportModalOpen(true)}
                className="mt-4 px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
              >
                Open Export Modal
              </button>
            </div>
          </div>
        );
      case 'settings':
        return (
          <Suspense fallback={<LoadingFallback />}>
            <div className="flex-1 overflow-auto">
              <SettingsPanel />
            </div>
          </Suspense>
        );
      default:
        return (
          <Suspense fallback={<LoadingFallback />}>
            <div className="flex-1 overflow-hidden">
              <DataPreview />
            </div>
          </Suspense>
        );
    }
  };

  return (
    <DataModelProvider>
      {showDataSourceSelector ? (
        <div className="h-screen overflow-hidden">
          <DataSourceSelector onDataSourceLoaded={handleDataSourceLoaded} />
          <ToastContainer toasts={toasts} onRemove={removeToast} />
        </div>
      ) : (
        <div className="h-screen flex flex-col bg-background overflow-hidden">
          <TopBar
            onShowAuth={() => setShowAuthModal(true)}
            onShowProfile={() => setShowProfilePanel(true)}
            onNewDataSource={handleNewDataSource}
            onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          />
          <div className="flex-1 flex overflow-hidden">
            <Sidebar />
            <main className="flex-1 flex flex-col overflow-hidden">
              {currentFile && <FileHeader />}
              <ErrorBoundary>
                {renderContent()}
              </ErrorBoundary>
            </main>
          </div>
          <StatusBar />
          <ExportModal 
            isOpen={exportModalOpen} 
            onClose={() => setExportModalOpen(false)} 
          />
          <ToastContainer toasts={toasts} onRemove={removeToast} />
          <KeyboardShortcutsModal 
            isOpen={showShortcuts} 
            onClose={() => setShowShortcuts(false)} 
          />
          <CommandPalette
            isOpen={commandPaletteOpen}
            onClose={() => setCommandPaletteOpen(false)}
            shortcuts={shortcuts}
          />
          <AuthModal 
            isOpen={showAuthModal} 
            onClose={() => setShowAuthModal(false)} 
          />
          <ProfilePanel 
            isOpen={showProfilePanel} 
            onClose={() => setShowProfilePanel(false)} 
          />
        </div>
      )}
    </DataModelProvider>
  );
}
