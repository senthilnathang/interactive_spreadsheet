import React, { useState, useEffect } from 'react';
import { Database, Loader2, CheckCircle, ChevronRight, ChevronLeft, Table2, RefreshCw } from 'lucide-react';
import { databaseExecutor, type TableInfo } from '@/lib/databaseExecutor';
import type { DatabaseType, DatabaseSource } from '@/types/datasource.types';

interface TableSelectorProps {
  connectionConfig: {
    databaseType: DatabaseType;
    host?: string;
    port?: number;
    database: string;
    username?: string;
    password?: string;
    ssl?: boolean;
  };
  onComplete: (tables: string[], data: Record<string, unknown>[]) => void;
  onBack: () => void;
}

export function TableSelector({ connectionConfig, onComplete, onBack }: TableSelectorProps) {
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [selectedTables, setSelectedTables] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [isConnecting, setIsConnecting] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadProgress, setLoadProgress] = useState(0);

  useEffect(() => {
    loadTables();
  }, []);

  const loadTables = async () => {
    setIsLoading(true);
    setIsConnecting(true);
    setError(null);
    setLoadProgress(10);

    try {
      const source: DatabaseSource = {
        type: 'database',
        databaseType: connectionConfig.databaseType,
        name: `${connectionConfig.databaseType} - ${connectionConfig.database}`,
        host: connectionConfig.host || 'localhost',
        port: connectionConfig.port,
        database: connectionConfig.database,
        username: connectionConfig.username,
        password: connectionConfig.password,
        ssl: connectionConfig.ssl,
        connected: false,
      };

      setLoadProgress(30);
      const connected = await databaseExecutor.connect(source);

      if (!connected) {
        setError('Failed to connect to database');
        setIsConnecting(false);
        setIsLoading(false);
        return;
      }

      setLoadProgress(60);
      const tableList = await databaseExecutor.getTables();
      setTables(tableList);
      setLoadProgress(100);
      setIsConnecting(false);
      setIsLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tables');
      setIsConnecting(false);
      setIsLoading(false);
    }
  };

  const toggleTable = (tableName: string) => {
    const newSelected = new Set(selectedTables);
    if (newSelected.has(tableName)) {
      newSelected.delete(tableName);
    } else {
      newSelected.add(tableName);
    }
    setSelectedTables(newSelected);
  };

  const selectAll = () => {
    setSelectedTables(new Set(tables.map(t => t.name)));
  };

  const deselectAll = () => {
    setSelectedTables(new Set());
  };

  const handleLoadData = async () => {
    if (selectedTables.size === 0) return;

    setIsLoading(true);
    setLoadProgress(0);

    try {
      let allData: Record<string, unknown>[] = [];
      const tableArray = Array.from(selectedTables);
      const totalTables = tableArray.length;
      
      console.log('[TableSelector] handleLoadData called', { tables: tableArray, count: totalTables });

      for (let i = 0; i < tableArray.length; i++) {
        const tableName = tableArray[i];
        setLoadProgress(Math.round(((i + 0.5) / totalTables) * 100));

        const query = `SELECT * FROM ${tableName} LIMIT 1000`;
        const result = await databaseExecutor.execute(query);

        const tableData = result.rows.map(row => ({
          ...row,
          _tableName: tableName,
        }));

        allData = [...allData, ...tableData];
        setLoadProgress(Math.round(((i + 1) / totalTables) * 100));
      }

      console.log('[TableSelector] Calling onComplete with', { tableCount: tableArray.length, dataLength: allData.length });
      onComplete(tableArray, allData);
    } catch (err) {
      console.error('[TableSelector] Error loading data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load data');
      setIsLoading(false);
    }
  };

  if (isConnecting) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Database className="w-12 h-12 text-primary mb-4" />
        <h3 className="text-lg font-semibold text-slate-200 mb-2">Connecting to Database</h3>
        <p className="text-slate-400 mb-4">{connectionConfig.databaseType} - {connectionConfig.database}</p>
        <div className="w-64 h-2 bg-slate-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${loadProgress}%` }}
          />
        </div>
        <p className="text-sm text-slate-500 mt-2">Establishing connection...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <div className="text-red-400 text-5xl mb-4">⚠️</div>
        <h3 className="text-lg font-semibold text-red-400 mb-2">Connection Failed</h3>
        <p className="text-slate-400 mb-4">{error}</p>
        <div className="flex gap-3">
          <button
            onClick={onBack}
            className="px-4 py-2 border border-slate-600 rounded-lg hover:bg-slate-700 transition-colors"
          >
            Go Back
          </button>
          <button
            onClick={loadTables}
            className="px-4 py-2 bg-primary rounded-lg hover:bg-primary/90 transition-colors"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-green-500/20 rounded-lg">
            <CheckCircle className="w-6 h-6 text-green-400" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-200">
              {connectionConfig.databaseType.toUpperCase()} - {connectionConfig.database}
            </h3>
            <p className="text-sm text-slate-400">Connected successfully</p>
          </div>
        </div>
        <button
          onClick={loadTables}
          className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
          title="Refresh tables"
        >
          <RefreshCw className="w-5 h-5 text-slate-400" />
        </button>
      </div>

      <div className="flex items-center justify-between mb-4">
        <div>
          <h4 className="font-medium text-slate-200">
            Select Tables ({selectedTables.size} of {tables.length})
          </h4>
          <p className="text-sm text-slate-500">
            Choose which tables to import
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={selectAll}
            className="text-sm text-primary hover:underline"
          >
            Select All
          </button>
          <span className="text-slate-600">|</span>
          <button
            onClick={deselectAll}
            className="text-sm text-slate-400 hover:text-slate-200 hover:underline"
          >
            Deselect All
          </button>
        </div>
      </div>

      <div className="space-y-2 max-h-[300px] overflow-y-auto mb-6">
        {tables.map((table) => (
          <label
            key={table.name}
            className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
              selectedTables.has(table.name)
                ? 'border-primary bg-primary/10'
                : 'border-slate-700 hover:border-slate-600'
            }`}
          >
            <input
              type="checkbox"
              checked={selectedTables.has(table.name)}
              onChange={() => toggleTable(table.name)}
              className="w-4 h-4 rounded border-slate-600 bg-slate-700 text-primary focus:ring-primary"
            />
            <Table2 className="w-4 h-4 text-slate-400" />
            <div className="flex-1">
              <div className="font-medium text-slate-200">{table.name}</div>
              <div className="text-xs text-slate-500">
                {table.schema && <span className="mr-2">Schema: {table.schema}</span>}
                <span>{table.rowCount?.toLocaleString() || '?'} rows</span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </label>
        ))}
      </div>

      {isLoading && (
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-2">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            <span className="text-sm text-slate-400">Loading data...</span>
          </div>
          <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${loadProgress}%` }}
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between pt-4 border-t border-slate-700">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-4 py-2 text-slate-400 hover:text-slate-200 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>

        <button
          onClick={handleLoadData}
          disabled={selectedTables.size === 0 || isLoading}
          className="flex items-center gap-2 px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading...
            </>
          ) : (
            <>
              Load {selectedTables.size} Table{selectedTables.size !== 1 ? 's' : ''}
              <ChevronRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
