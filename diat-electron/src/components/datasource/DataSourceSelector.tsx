import React, { useState, useEffect } from 'react';
import {
  Database,
  FileSpreadsheet,
  Globe,
  Plus,
  History,
  ChevronRight,
  Layers,
  Loader2,
  Minus,
  Square,
  X,
  Maximize2,
  Trash2,
  Clock,
} from 'lucide-react';
import { useDataSourceStore } from '@/store/dataSourceStore';
import { useFileStore } from '@/store/fileStore';
import { useDataModel } from '@/context/DataModelContext';
import { useResponsive } from '@/hooks/useResponsive';
import { FileUploader } from './FileUploader';
import { DatabaseConnector } from './DatabaseConnector';
import { ApiConnector } from './ApiConnector';
import { parseFileWithMeta } from '@/lib/parser';
import { useFileParser } from '@/hooks/useFileParser';
import { databaseExecutor } from '@/lib/databaseExecutor';
import type { DataSourceType, DataSourceConfig, FileSource, DatabaseSource } from '@/types/datasource.types';
import type { ParsedFile, ParsedSheet } from '@/types/file.types';

function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
}

function formatRelativeTime(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

function formatRowCount(count?: number): string {
  if (!count) return '';
  if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M rows`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K rows`;
  return `${count} rows`;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  const greetings = ['Hey there', 'How\'s it going', 'Good to see you', 'Welcome back'];
  const randomGreeting = greetings[Math.floor(Math.random() * greetings.length)];
  if (hour < 12) return `Good morning`;
  if (hour < 17) return `Good afternoon`;
  if (hour < 21) return `Good evening`;
  return randomGreeting;
}

interface DataSourceSelectorProps {
  onDataSourceLoaded?: () => void;
}

export function DataSourceSelector({ onDataSourceLoaded }: DataSourceSelectorProps) {
  const { dataSources, addDataSource, setActiveDataSource } = useDataSourceStore();
  const { setCurrentFile } = useFileStore();
  const { loadDataSource } = useDataModel();
  const { parseFileFromPath } = useFileParser();
  const { isMobile, isTablet } = useResponsive();
  const [selectedType, setSelectedType] = useState<DataSourceType | null>(null);
  const [showConnector, setShowConnector] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');

  const handleFileUpload = async (files: File[]) => {
    if (files.length === 0) return;
    
    const file = files[0];
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    
    setIsLoading(true);
    setLoadingMessage(`Parsing ${file.name}...`);
    
    try {
      const buffer = await file.arrayBuffer();
      const parsedFile = parseFileWithMeta(
        buffer,
        file.name,
        (file as any).path || file.name,
        file.size,
        file.lastModified,
      );

      // Flatten sheet data for DataModel context
      const allData = parsedFile.sheets.flatMap(s => s.data);
      const columns = allData.length > 0
        ? Object.keys(allData[0]).map(name => ({ name, type: 'string' as const, nullable: true }))
        : [];

      const sourceConfig: DataSourceConfig = {
        id: generateId(),
        name: file.name,
        type: 'file',
        source: {
          type: 'file',
          fileType: ext as 'csv' | 'xlsx' | 'xls' | 'ods' | 'json' | 'parquet',
          fileName: file.name,
          filePath: (file as any).path || file.name,
          fileSize: file.size,
          lastModified: file.lastModified,
        },
        createdAt: Date.now(),
        updatedAt: Date.now(),
        isActive: true,
        metadata: {
          rowCount: allData.length,
          columnCount: columns.length,
        },
      };

      addDataSource(sourceConfig);
      await loadDataSource(sourceConfig, allData, columns);
      setCurrentFile(parsedFile);
      setShowConnector(false);

      if (onDataSourceLoaded) {
        onDataSourceLoaded();
      }
    } catch (err) {
      console.error('Failed to parse file:', err);
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const handleDatabaseConnect = async (
    config: Partial<DataSourceConfig['source']>,
    tables: string[],
    data: Record<string, unknown>[]
  ) => {
    console.log('[DataSourceSelector] handleDatabaseConnect called', { tables, dataLength: data.length });
    
    try {
      const sourceConfig: DataSourceConfig = {
        id: generateId(),
        name: (config as any).name || 'Database Connection',
        type: 'database',
        source: {
          type: 'database',
          databaseType: (config as any).databaseType || 'postgresql',
          name: (config as any).name || 'Database',
          host: (config as any).host,
          port: (config as any).port,
          database: (config as any).database,
          username: (config as any).username,
          password: (config as any).password,
          ssl: (config as any).ssl,
          connected: true,
        } as DataSourceConfig['source'],
        createdAt: Date.now(),
        updatedAt: Date.now(),
        isActive: true,
        metadata: {
          rowCount: data.length,
          columnCount: data.length > 0 ? Object.keys(data[0]).length : 0,
        },
      };
      
      const columns = data.length > 0
        ? Object.keys(data[0]).map(name => ({
            name,
            type: 'string' as const,
            nullable: true,
          }))
        : [];
      
      setIsLoading(true);
      setLoadingMessage(`Loaded ${data.length.toLocaleString()} rows from ${tables.length} table(s)...`);
      
      console.log('[DataSourceSelector] Adding data source to store...');
      addDataSource(sourceConfig);
      console.log('[DataSourceSelector] Data source added, store state:', useDataSourceStore.getState());
      
      console.log('[DataSourceSelector] Loading data into context...');
      await loadDataSource(sourceConfig, data, columns);
      console.log('[DataSourceSelector] Data loaded into context');
      
      const dbName = (config as any).database || 'Database';
      const sheetNames = tables.map(t => `${dbName}.${t}`);
      const parsedFile: ParsedFile = {
        metadata: {
          name: dbName,
          path: `${(config as any).host || 'localhost'}/${dbName}`,
          size: 0,
          modified: new Date(),
          sheets: sheetNames.length > 0 ? sheetNames : [dbName],
        },
        sheets: tables.map(tableName => {
          const tableData = data.filter(row => (row as any)._tableName === tableName);
          const sheetData = tableData.length > 0 ? tableData : data;
          return {
            name: `${dbName}.${tableName}`,
            data: sheetData,
            rowCount: sheetData.length,
            colCount: columns.length,
          };
        }),
      };

      if (parsedFile.sheets.length === 0) {
        parsedFile.sheets.push({
          name: dbName,
          data: data,
          rowCount: data.length,
          colCount: columns.length,
        });
      }
      
      console.log('[DataSourceSelector] Setting file store...');
      setCurrentFile(parsedFile);
      console.log('[DataSourceSelector] File store set');
      
      console.log('[DataSourceSelector] Closing modal...');
      setShowConnector(false);
      
      console.log('[DataSourceSelector] Calling onDataSourceLoaded callback...');
      if (onDataSourceLoaded) {
        onDataSourceLoaded();
      }
      
      setIsLoading(false);
      setLoadingMessage('');
      console.log('[DataSourceSelector] handleDatabaseConnect complete');
    } catch (error) {
      console.error('[DataSourceSelector] Error in handleDatabaseConnect:', error);
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const handleApiConnect = (config: Partial<DataSourceConfig['source']>) => {
    try {
      const sourceConfig: DataSourceConfig = {
        id: generateId(),
        name: (config as any).name || 'API Connection',
        type: 'api',
        source: {
          type: 'api',
          name: (config as any).name || 'API',
          baseUrl: (config as any).baseUrl,
          authType: (config as any).authType || 'none',
          endpoints: [],
        } as DataSourceConfig['source'],
        createdAt: Date.now(),
        updatedAt: Date.now(),
        isActive: true,
      };

      addDataSource(sourceConfig);
      setShowConnector(false);
    } catch (error) {
      console.error('Failed to configure API connection:', error);
    }
  };

  const handleSelectDataSource = async (id: string) => {
    const ds = dataSources.find(d => d.id === id);
    if (!ds) return;

    setActiveDataSource(id);

    if (ds.type === 'file' && ds.source.type === 'file') {
      const fileSource = ds.source as FileSource;
      // Re-read the file from disk via Electron IPC
      setIsLoading(true);
      setLoadingMessage(`Re-loading ${fileSource.fileName}...`);
      try {
        const parsedFile = await parseFileFromPath(fileSource.filePath);
        if (parsedFile) {
          // Also load into DataModel context
          const data = parsedFile.sheets.flatMap(s => s.data);
          const columns = data.length > 0
            ? Object.keys(data[0]).map(name => ({ name, type: 'string' as const, nullable: true }))
            : [];
          await loadDataSource(ds, data, columns);
          if (onDataSourceLoaded) onDataSourceLoaded();
        }
      } catch (err) {
        console.error('Failed to reload file:', err);
      } finally {
        setIsLoading(false);
        setLoadingMessage('');
      }
    } else if (ds.type === 'database' && ds.source.type === 'database') {
      const dbSource = ds.source as DatabaseSource;
      setIsLoading(true);
      setLoadingMessage(`Reconnecting to ${dbSource.name || dbSource.database}...`);
      try {
        const connected = await databaseExecutor.connect(dbSource);
        if (!connected) {
          // Fallback: open connector so user can fix settings
          setIsLoading(false);
          setLoadingMessage('');
          setSelectedType('database');
          setShowConnector(true);
          return;
        }
        const tableList = await databaseExecutor.getTables();
        const tableNames = tableList.map(t => t.name);

        // Load all tables
        let allData: Record<string, unknown>[] = [];
        for (const tableName of tableNames) {
          const result = await databaseExecutor.execute(`SELECT * FROM ${tableName} LIMIT 1000`);
          allData = [...allData, ...result.rows.map(row => ({ ...row, _tableName: tableName }))];
        }

        // Reuse handleDatabaseConnect flow
        handleDatabaseConnect(
          {
            type: 'database',
            databaseType: dbSource.databaseType,
            name: dbSource.name,
            host: dbSource.host,
            port: dbSource.port,
            database: dbSource.database,
            username: dbSource.username,
            password: dbSource.password,
            ssl: dbSource.ssl,
          },
          tableNames,
          allData,
        );
      } catch (err) {
        console.error('Failed to reconnect:', err);
        setIsLoading(false);
        setLoadingMessage('');
        setSelectedType('database');
        setShowConnector(true);
      }
    } else if (ds.type === 'api') {
      setSelectedType('api');
      setShowConnector(true);
    }
  };

  const dataSourceOptions = [
    {
      type: 'file' as DataSourceType,
      title: 'Upload File',
      description: 'CSV, Excel, JSON, Parquet',
      icon: <FileSpreadsheet className="w-8 h-8" />,
      color: 'bg-green-500',
    },
    {
      type: 'database' as DataSourceType,
      title: 'Database',
      description: 'PostgreSQL, MySQL, SQL Server, etc.',
      icon: <Database className="w-8 h-8" />,
      color: 'bg-blue-500',
    },
    {
      type: 'api' as DataSourceType,
      title: 'Web API',
      description: 'REST, GraphQL endpoints',
      icon: <Globe className="w-8 h-8" />,
      color: 'bg-purple-500',
    },
  ];

  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    window.electronAPI?.isMaximized().then(setIsMaximized);
    window.electronAPI?.onMaximizeChange(setIsMaximized);
  }, []);

  const { removeDataSource } = useDataSourceStore();

  const handleRemoveRecent = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    removeDataSource(id);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Window controls for frameless Electron window */}
      <div className="titlebar fixed top-0 left-0 right-0 z-50 flex items-center justify-end h-10 px-1">
        <div className="titlebar-no-drag flex items-center">
          <button
            onClick={() => window.electronAPI?.minimizeWindow()}
            className="w-10 h-10 flex items-center justify-center hover:bg-white/10 transition-colors rounded"
            aria-label="Minimize"
          >
            <Minus className="w-4 h-4 text-slate-400" />
          </button>
          <button
            onClick={() => window.electronAPI?.maximizeWindow()}
            className="w-10 h-10 flex items-center justify-center hover:bg-white/10 transition-colors rounded"
            aria-label={isMaximized ? 'Restore' : 'Maximize'}
          >
            {isMaximized ? (
              <Square className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <Maximize2 className="w-4 h-4 text-slate-400" />
            )}
          </button>
          <button
            onClick={() => window.electronAPI?.closeWindow()}
            className="w-10 h-10 flex items-center justify-center hover:bg-red-500 hover:text-white transition-colors rounded"
            aria-label="Close"
          >
            <X className="w-4 h-4 text-slate-400 hover:text-white" />
          </button>
        </div>
      </div>

      {isLoading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="flex flex-col items-center gap-4 p-6 sm:p-8 bg-slate-800 rounded-2xl border border-slate-700">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <p className="text-slate-300 text-center">{loadingMessage}</p>
          </div>
        </div>
      )}
      <div className={`max-w-6xl mx-auto ${isMobile ? 'p-4 pt-12' : 'p-6 sm:p-8 pt-14'}`}>
        <div className={`${isMobile ? 'mb-6' : 'mb-8 sm:mb-10'}`}>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-primary/20 rounded-xl">
              <Layers className="w-7 h-7 text-primary" />
            </div>
            <div>
              <h1 className={`${isMobile ? 'text-xl' : 'text-2xl sm:text-3xl'} font-bold text-slate-100`}>
                {getGreeting()}
              </h1>
              <p className={`${isMobile ? 'text-xs' : 'text-sm'} text-slate-500`}>
                DataInsight — connect your data, ask questions, build dashboards.
              </p>
            </div>
          </div>
        </div>

        {dataSources.length > 0 && (
          <div className="mb-6 sm:mb-8">
            <div className="flex items-center gap-2 mb-3 sm:mb-4">
              <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400" />
              <h2 className={`${isMobile ? 'text-base' : 'text-lg'} font-semibold text-slate-300`}>Pick up where you left off</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {dataSources.slice(0, 6).map((ds) => {
                const rowInfo = formatRowCount(ds.metadata?.rowCount);
                const timeInfo = formatRelativeTime(ds.updatedAt || ds.createdAt);
                return (
                <button
                  key={ds.id}
                  onClick={() => handleSelectDataSource(ds.id)}
                  className="relative flex items-center gap-3 sm:gap-4 p-3 sm:p-4 bg-slate-800/50 border border-slate-700 rounded-xl hover:border-primary hover:bg-slate-800 transition-all text-left group"
                >
                  <div className={`p-2 sm:p-3 rounded-lg ${
                    ds.type === 'file' ? 'bg-green-500/20 text-green-400' :
                    ds.type === 'database' ? 'bg-blue-500/20 text-blue-400' :
                    'bg-purple-500/20 text-purple-400'
                  }`}>
                    {ds.type === 'file' ? <FileSpreadsheet className="w-5 h-5 sm:w-6 sm:h-6" /> :
                     ds.type === 'database' ? <Database className="w-5 h-5 sm:w-6 sm:h-6" /> :
                     <Globe className="w-5 h-5 sm:w-6 sm:h-6" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-200 truncate text-sm sm:text-base">{ds.name}</p>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="capitalize">{ds.type}</span>
                      {rowInfo && <><span>&middot;</span><span>{rowInfo}</span></>}
                      <span>&middot;</span>
                      <span>{timeInfo}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => handleRemoveRecent(e, ds.id)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleRemoveRecent(e as any, ds.id); }}
                      className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-red-500/20 hover:text-red-400 text-slate-500 transition-all"
                      title="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </span>
                    <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-slate-500 group-hover:text-primary transition-colors" />
                  </div>
                </button>
                );
              })}
            </div>
          </div>
        )}

        {dataSources.length === 0 ? (
          /* Onboarding cards for new users - Metabase-inspired getting started */
          <div className="mb-6 sm:mb-8">
            <h2 className={`${isMobile ? 'text-base' : 'text-lg'} font-semibold text-slate-300 mb-4`}>Get started</h2>
            <div className={`grid gap-4 ${isMobile ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'}`}>
              {dataSourceOptions.map((option, index) => (
                <button
                  key={option.type}
                  onClick={() => {
                    setSelectedType(option.type);
                    setShowConnector(true);
                  }}
                  className="relative flex flex-col p-5 sm:p-6 bg-slate-800/40 border border-slate-700/80 rounded-2xl hover:border-primary/60 hover:bg-slate-800/60 hover:shadow-lg hover:shadow-primary/5 transition-all group text-left overflow-hidden"
                >
                  <div className={`absolute top-0 right-0 w-28 h-28 ${option.color} opacity-5 rounded-bl-full group-hover:opacity-10 transition-opacity`} />
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold ${option.color} text-white`}>
                      {index + 1}
                    </div>
                    <div className={`p-2 rounded-lg ${option.color}/20`}>
                      {React.cloneElement(option.icon as React.ReactElement, { className: 'w-5 h-5' })}
                    </div>
                  </div>
                  <h3 className="text-lg font-semibold text-slate-200 mb-1">{option.title}</h3>
                  <p className="text-slate-400 text-sm mb-4 flex-1">{option.description}</p>
                  <div className="flex items-center gap-1.5 text-primary text-sm font-medium group-hover:gap-2.5 transition-all">
                    <span>Get started</span>
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Compact add-new section when recent sources exist */
          <div className="mb-6 sm:mb-8">
            <div className="flex items-center gap-2 mb-3 sm:mb-4">
              <Plus className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400" />
              <h2 className={`${isMobile ? 'text-base' : 'text-lg'} font-semibold text-slate-300`}>Add new data source</h2>
            </div>
            <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
              {dataSourceOptions.map((option) => (
                <button
                  key={option.type}
                  onClick={() => {
                    setSelectedType(option.type);
                    setShowConnector(true);
                  }}
                  className="flex items-center gap-3 p-3.5 bg-slate-800/30 border border-slate-700 rounded-xl hover:border-primary/50 hover:bg-slate-800/50 transition-all group"
                >
                  <div className={`p-2 rounded-lg ${option.color}/20 text-white`}>
                    {React.cloneElement(option.icon as React.ReactElement, { className: 'w-5 h-5' })}
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-medium text-slate-200 text-sm">{option.title}</p>
                    <p className="text-xs text-slate-500">{option.description}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-primary transition-colors" />
                </button>
              ))}
            </div>
          </div>
        )}

        {showConnector && selectedType && (
          <div 
            className="fixed inset-0 bg-black/70 flex items-center justify-center z-[9999] p-2 sm:p-4"
            style={{ isolation: 'isolate' }}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setShowConnector(false);
              }
            }}
          >
            <div 
              className="relative bg-slate-800 border border-slate-700 rounded-xl sm:rounded-2xl w-full max-w-full sm:max-w-4xl max-h-[95vh] sm:max-h-[90vh] overflow-auto shadow-2xl"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              tabIndex={-1}
            >
              <div className="flex items-center justify-between p-3 sm:p-6 border-b border-slate-700">
                <h2 className={`${isMobile ? 'text-base' : 'text-xl'} font-semibold text-slate-200`}>
                  {selectedType === 'file' && 'Upload File'}
                  {selectedType === 'database' && 'Connect Database'}
                  {selectedType === 'api' && 'Connect API'}
                </h2>
                <button
                  onClick={() => setShowConnector(false)}
                  className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
                >
                  <svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="p-3 sm:p-6 overflow-auto max-h-[calc(95vh-60px)] sm:max-h-[calc(90vh-80px)]">
                {selectedType === 'file' && (
                  <FileUploader
                    onUpload={handleFileUpload}
                    onCancel={() => setShowConnector(false)}
                  />
                )}
                {selectedType === 'database' && (
                  <DatabaseConnector
                    onConnect={handleDatabaseConnect}
                    onCancel={() => setShowConnector(false)}
                  />
                )}
                {selectedType === 'api' && (
                  <ApiConnector
                    onConnect={handleApiConnect}
                    onCancel={() => setShowConnector(false)}
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
