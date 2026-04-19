import React, { useState } from 'react';
import { useResponsive } from '@/hooks/useResponsive';
import {
  BarChart3,
  Table2,
  Columns,
  GitCompareArrows,
  Activity,
  LineChart,
  CircleDot,
  Network,
  Settings,
  Layers,
  ChevronLeft,
  ChevronRight,
  Database,
  FileSpreadsheet,
  X,
  LayoutDashboard,
  FlaskConical,
  Sigma,
  Plug,
  TerminalSquare,
} from 'lucide-react';
import { useUIStore } from '@/store/uiStore';
import { useDataSourceStore } from '@/store/dataSourceStore';
import { useFileStore } from '@/store/fileStore';

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  shortcut?: string;
}

interface SidebarProps {
  className?: string;
}

export function Sidebar({ className = '' }: SidebarProps) {
  const { activeTab, setActiveTab } = useUIStore();
  const { currentFile } = useFileStore();
  const { isMobile, isTablet } = useResponsive();
  const [isExpanded, setIsExpanded] = useState(!isMobile);
  const hasData = !!currentFile;
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const analyzeItems: NavItem[] = [
    { id: 'preview', label: 'Data Preview', icon: <Table2 className="w-[18px] h-[18px]" />, shortcut: '1' },
    { id: 'query', label: 'Query', icon: <TerminalSquare className="w-[18px] h-[18px]" /> },
    { id: 'summary', label: 'Summary', icon: <BarChart3 className="w-[18px] h-[18px]" />, shortcut: '2' },
    { id: 'pivot', label: 'Pivot Table', icon: <Columns className="w-[18px] h-[18px]" />, shortcut: '3' },
    { id: 'columns', label: 'Columns', icon: <GitCompareArrows className="w-[18px] h-[18px]" />, shortcut: '4' },
    { id: 'correlations', label: 'Correlations', icon: <Network className="w-[18px] h-[18px]" />, shortcut: '5' },
    { id: 'quality', label: 'Data Quality', icon: <CircleDot className="w-[18px] h-[18px]" />, shortcut: '6' },
  ];

  const visualizeItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-[18px] h-[18px]" />, shortcut: '7' },
    { id: 'report', label: 'Report', icon: <FileSpreadsheet className="w-[18px] h-[18px]" /> },
  ];

  const advancedItems: NavItem[] = [
    { id: 'statistics', label: 'Statistics', icon: <FlaskConical className="w-[18px] h-[18px]" /> },
    { id: 'timeseries', label: 'Time Series', icon: <LineChart className="w-[18px] h-[18px]" /> },
    { id: 'outliers', label: 'Outliers', icon: <Activity className="w-[18px] h-[18px]" /> },
    { id: 'clustering', label: 'Clustering', icon: <Network className="w-[18px] h-[18px]" /> },
    { id: 'transform', label: 'Transform', icon: <GitCompareArrows className="w-[18px] h-[18px]" /> },
    { id: 'formula', label: 'Formula', icon: <Sigma className="w-[18px] h-[18px]" /> },
    { id: 'connectors', label: 'Connectors', icon: <Plug className="w-[18px] h-[18px]" /> },
  ];

  const alwaysEnabledTabs = new Set(['settings', 'connectors']);

  const handleNavClick = (tabId: string) => {
    if (!hasData && !alwaysEnabledTabs.has(tabId)) return;
    setActiveTab(tabId as any);
    if (isMobile) setIsMobileOpen(false);
  };

  const renderNavItem = (item: NavItem) => {
    const isActive = activeTab === item.id;
    const disabled = !hasData && !alwaysEnabledTabs.has(item.id);

    return (
      <button
        key={item.id}
        onClick={() => handleNavClick(item.id)}
        disabled={disabled}
        className={`relative w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-all ${
          disabled
            ? 'text-muted-foreground/30 cursor-not-allowed'
            : isActive
              ? 'bg-primary/10 text-primary font-medium'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
        } ${isExpanded ? 'justify-start' : 'justify-center'}`}
        title={!isExpanded ? item.label : undefined}
      >
        {/* Active indicator - left accent bar (Metabase style) */}
        {isActive && (
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 bg-primary rounded-r-full" />
        )}
        {item.icon}
        {isExpanded && (
          <>
            <span className="flex-1 text-left truncate">{item.label}</span>
            {item.shortcut && (
              <kbd className="text-[10px] text-muted-foreground/40 font-mono">{item.shortcut}</kbd>
            )}
          </>
        )}
      </button>
    );
  };

  const renderSection = (label: string, items: NavItem[]) => (
    <>
      {isExpanded && (
        <p className="px-3 pt-4 pb-1.5 text-[10px] font-semibold text-muted-foreground/60 uppercase tracking-widest">
          {label}
        </p>
      )}
      {!isExpanded && <div className="my-2 mx-2 border-t border-border" />}
      <div className="space-y-0.5">
        {items.map(renderNavItem)}
      </div>
    </>
  );

  const sidebarWidth = isExpanded ? 'w-56' : 'w-14';

  const sidebarContent = (
    <div className={`flex flex-col h-full bg-card border-r border-border ${className}`}>
      {/* Collapse toggle */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-border">
        {isExpanded ? (
          <>
            <span className="text-[11px] font-semibold text-muted-foreground/70 uppercase tracking-wider">Navigation</span>
            <button onClick={() => setIsExpanded(false)} className="p-1 hover:bg-muted rounded transition-colors">
              <ChevronLeft className="w-3.5 h-3.5 text-muted-foreground" />
            </button>
          </>
        ) : (
          <button onClick={() => setIsExpanded(true)} className="p-1 hover:bg-muted rounded transition-colors mx-auto">
            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
          </button>
        )}
      </div>

      {/* Nav sections */}
      <nav className="flex-1 overflow-auto px-1.5 py-1">
        {renderSection('Analyze', analyzeItems)}
        {renderSection('Visualize', visualizeItems)}
        {(isExpanded || !isExpanded) && renderSection('Advanced', advancedItems)}
      </nav>

      {/* Settings at bottom */}
      <div className="px-1.5 py-2 border-t border-border">
        {renderNavItem({ id: 'settings', label: 'Settings', icon: <Settings className="w-[18px] h-[18px]" /> })}
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <>
        <button
          onClick={() => setIsMobileOpen(true)}
          className="fixed bottom-4 left-4 z-40 p-3.5 bg-primary text-white rounded-full shadow-lg hover:bg-primary/90 transition-colors lg:hidden"
          aria-label="Open menu"
        >
          <Layers className="w-5 h-5" />
        </button>

        {isMobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-black/50" onClick={() => setIsMobileOpen(false)} />
            <div className="absolute left-0 top-0 bottom-0 w-64 animate-slide-in">
              <div className="relative h-full">
                <button
                  onClick={() => setIsMobileOpen(false)}
                  className="absolute top-3 right-3 z-10 p-1.5 hover:bg-muted rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
                {sidebarContent}
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div className={`hidden lg:block ${sidebarWidth} transition-all duration-200`}>
      {sidebarContent}
    </div>
  );
}

