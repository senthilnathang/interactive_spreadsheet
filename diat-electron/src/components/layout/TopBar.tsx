import { useState, useEffect, useRef } from 'react';
import {
  Minus, Square, X, Maximize2,
  FilePlus, FolderOpen, FileX, ChevronDown, ChevronRight,
  Menu, LogIn, Layers, Plus, Search,
} from 'lucide-react';
import { useFileStore } from '@/store/fileStore';
import { useFileParser } from '@/hooks/useFileParser';
import { useAuthStore } from '@/store/authStore';
import { useDataSourceStore } from '@/store/dataSourceStore';
import { useResponsive } from '@/hooks/useResponsive';

interface TopBarProps {
  onShowAuth?: () => void;
  onShowProfile?: () => void;
  onToggleSidebar?: () => void;
  onNewDataSource?: () => void;
  onOpenCommandPalette?: () => void;
  className?: string;
}

export function TopBar({
  onShowAuth,
  onShowProfile,
  onToggleSidebar,
  onNewDataSource,
  onOpenCommandPalette,
  className = '',
}: TopBarProps) {
  const [isMaximized, setIsMaximized] = useState(false);
  const [showFileMenu, setShowFileMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { currentFile, clearFile } = useFileStore();
  const { openFileDialog } = useFileParser();
  const { user, isAuthenticated } = useAuthStore();
  const { getActiveDataSource } = useDataSourceStore();
  const { isMobile } = useResponsive();
  const activeDS = getActiveDataSource();

  useEffect(() => {
    window.electronAPI?.isMaximized().then(setIsMaximized);
    window.electronAPI?.onMaximizeChange(setIsMaximized);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowFileMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className={`titlebar h-11 bg-card border-b border-border flex items-center justify-between ${className}`}>
      {/* Left: Logo + Breadcrumb */}
      <div className="titlebar flex items-center gap-1 flex-1 min-w-0 pl-3">
        {isMobile && onToggleSidebar && (
          <button onClick={onToggleSidebar} className="p-1.5 hover:bg-muted rounded-lg mr-1" aria-label="Toggle menu">
            <Menu className="w-4 h-4" />
          </button>
        )}

        {/* App logo */}
        <div className="flex items-center gap-2 mr-1">
          <div className="w-6 h-6 rounded-lg bg-primary/20 flex items-center justify-center">
            <Layers className="w-3.5 h-3.5 text-primary" />
          </div>
          <span className="text-sm font-semibold text-foreground hidden sm:block">DataInsight</span>
        </div>

        {/* Breadcrumb separator + data source info */}
        {activeDS && (
          <div className="flex items-center gap-1 min-w-0 text-muted-foreground">
            <ChevronRight className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="text-xs capitalize flex-shrink-0">{activeDS.type}</span>
            {currentFile && (
              <>
                <ChevronRight className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="text-xs truncate max-w-[200px]" title={currentFile.metadata.name}>
                  {currentFile.metadata.name}
                </span>
              </>
            )}
          </div>
        )}

        {/* File menu */}
        <div className="relative ml-2" ref={menuRef}>
          <button
            onClick={() => setShowFileMenu(!showFileMenu)}
            className="flex items-center gap-1 px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground rounded transition-colors"
          >
            <span>File</span>
            <ChevronDown className="w-3 h-3" />
          </button>

          {showFileMenu && (
            <div className="absolute top-full left-0 mt-1 w-52 bg-card border rounded-lg shadow-xl z-50 py-1">
              <button
                onClick={() => { onNewDataSource?.(); clearFile(); setShowFileMenu(false); }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-muted transition-colors"
              >
                <FilePlus className="w-4 h-4 text-muted-foreground" />
                <span>New Data Source</span>
              </button>
              <button
                onClick={() => { openFileDialog(); setShowFileMenu(false); }}
                className="w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-muted transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <FolderOpen className="w-4 h-4 text-muted-foreground" />
                  <span>Open...</span>
                </div>
                <kbd className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">Ctrl+O</kbd>
              </button>
              {currentFile && (
                <>
                  <div className="my-1 border-t border-border" />
                  <button
                    onClick={() => { onNewDataSource?.(); clearFile(); setShowFileMenu(false); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-muted transition-colors"
                  >
                    <FileX className="w-4 h-4 text-muted-foreground" />
                    <span className="truncate">Close {currentFile.metadata.name}</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Center: Search trigger */}
      {!isMobile && (
        <button
          onClick={onOpenCommandPalette}
          className="flex items-center gap-2 px-3 py-1.5 bg-muted/50 border border-border rounded-lg hover:bg-muted transition-colors mx-4 min-w-[200px] max-w-[320px]"
        >
          <Search className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-xs text-muted-foreground flex-1 text-left">Search...</span>
          <kbd className="text-[10px] text-muted-foreground/60 bg-background px-1.5 py-0.5 rounded border border-border">Ctrl+K</kbd>
        </button>
      )}

      {/* Right: Actions + Window controls */}
      <div className="titlebar-no-drag flex items-center gap-0.5 pr-1">
        {onNewDataSource && (
          <button
            onClick={onNewDataSource}
            className="flex items-center gap-1.5 px-2.5 py-1.5 mr-1 text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg transition-colors"
            aria-label="New data source"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">New</span>
          </button>
        )}

        {isAuthenticated ? (
          <button
            onClick={onShowProfile}
            className="flex items-center gap-1.5 px-2 py-1.5 hover:bg-muted rounded-lg transition-colors mr-1"
          >
            <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <span className="text-xs text-muted-foreground hidden md:inline">{user?.name}</span>
          </button>
        ) : (
          <button
            onClick={onShowAuth}
            className="flex items-center gap-1.5 px-2 py-1.5 hover:bg-muted rounded-lg transition-colors mr-1"
          >
            <LogIn className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="text-xs hidden sm:inline">Sign In</span>
          </button>
        )}

        <div className="w-px h-5 bg-border mx-1 hidden sm:block" />

        <button onClick={() => window.electronAPI?.minimizeWindow()} className="w-9 h-9 flex items-center justify-center hover:bg-muted rounded transition-colors" aria-label="Minimize">
          <Minus className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
        {!isMobile && (
          <button onClick={() => window.electronAPI?.maximizeWindow()} className="w-9 h-9 flex items-center justify-center hover:bg-muted rounded transition-colors" aria-label={isMaximized ? 'Restore' : 'Maximize'}>
            {isMaximized ? <Square className="w-3 h-3 text-muted-foreground" /> : <Maximize2 className="w-3.5 h-3.5 text-muted-foreground" />}
          </button>
        )}
        <button onClick={() => window.electronAPI?.closeWindow()} className="w-9 h-9 flex items-center justify-center hover:bg-destructive hover:text-destructive-foreground rounded transition-colors" aria-label="Close">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
}
