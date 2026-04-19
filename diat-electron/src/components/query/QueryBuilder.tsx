import React, { useState, useMemo } from 'react';
import { Play, RotateCcw, Columns, Filter, Clock } from 'lucide-react';
import { useDataModel } from '@/context/DataModelContext';
import type { ColumnSchema } from '@/context/DataModelContext';

interface QueryBuilderProps {
  onQueryComplete?: (rows: Record<string, unknown>[], columns: string[]) => void;
}

export function QueryBuilder({ onQueryComplete }: QueryBuilderProps) {
  const { dataModel, executeQuery } = useDataModel();
  const [query, setQuery] = useState('SELECT * FROM data LIMIT 100');
  const [isExecuting, setIsExecuting] = useState(false);
  const [results, setResults] = useState<Record<string, unknown>[] | null>(null);
  const [executionTime, setExecutionTime] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const columns = dataModel?.columns || [];

  const quickFilters = useMemo(() => {
    if (!columns.length) return [];
    return columns.slice(0, 5).map(col => ({
      column: col.name,
      value: col.sample,
      type: col.type,
    }));
  }, [columns]);

  const handleExecute = async () => {
    if (!query.trim()) return;
    
    setIsExecuting(true);
    setError(null);
    
    try {
      const result = await executeQuery(query);
      setResults(result.rows);
      setExecutionTime(result.executionTime);
      onQueryComplete?.(result.rows, result.columns);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Query execution failed');
      setResults(null);
    } finally {
      setIsExecuting(false);
    }
  };

  const handleQuickFilter = (column: string) => {
    const col = columns.find(c => c.name === column);
    if (col) {
      setQuery(`SELECT * FROM data WHERE ${column} = '${col.sample ?? ''}'`);
    }
  };

  const handleSelectAll = () => {
    const colNames = columns.map(c => c.name).join(', ');
    setQuery(`SELECT ${colNames} FROM data`);
  };

  const handleLimit = (limit: number) => {
    setQuery(`SELECT * FROM data LIMIT ${limit}`);
  };

  const handleReset = () => {
    setQuery('SELECT * FROM data LIMIT 100');
    setResults(null);
    setExecutionTime(null);
    setError(null);
  };

  const getTypeColor = (type: ColumnSchema['type']) => {
    switch (type) {
      case 'number': return 'text-blue-400 bg-blue-400/10';
      case 'boolean': return 'text-purple-400 bg-purple-400/10';
      case 'date':
      case 'datetime': return 'text-green-400 bg-green-400/10';
      default: return 'text-slate-400 bg-slate-400/10';
    }
  };

  if (!dataModel) {
    return (
      <div className="p-6 text-center text-slate-400">
        No data source loaded. Please select a data source first.
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 p-4 border-b border-slate-700 bg-slate-800/50">
        <div className="flex-1 flex items-center gap-2">
          <span className="text-slate-400 text-sm font-medium">SQL Query</span>
          {columns.length > 0 && (
            <span className="text-xs text-slate-500">
              {columns.length} columns, {dataModel.rowCount} rows
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleReset}
            className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-700 rounded-lg transition-colors"
            title="Reset query"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-4 border-b border-slate-700">
        <div className="relative">
          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                handleExecute();
              }
            }}
            className="w-full h-32 px-4 py-3 bg-slate-900 border border-slate-700 rounded-xl text-slate-200 font-mono text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none resize-none"
            placeholder="SELECT * FROM data"
          />
          <div className="absolute bottom-3 right-3 flex items-center gap-2">
            <span className="text-xs text-slate-500">Ctrl+Enter to run</span>
            <button
              onClick={handleExecute}
              disabled={isExecuting || !query.trim()}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isExecuting ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              Run
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4 p-4 border-b border-slate-700 bg-slate-800/30">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-sm text-slate-400">Quick filters:</span>
          {quickFilters.map((filter) => (
            <button
              key={filter.column}
              onClick={() => handleQuickFilter(filter.column)}
              className="px-2 py-1 text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 rounded transition-colors"
            >
              {filter.column} = {String(filter.value ?? '').slice(0, 20)}
            </button>
          ))}
        </div>
        <div className="flex-1" />
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-400">Limit:</span>
          {[10, 50, 100, 500].map((limit) => (
            <button
              key={limit}
              onClick={() => handleLimit(limit)}
              className="px-2 py-1 text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 rounded transition-colors"
            >
              {limit}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-4 p-4 border-b border-slate-700 bg-slate-800/30">
        <button
          onClick={handleSelectAll}
          className="flex items-center gap-2 px-3 py-1.5 text-sm bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg transition-colors"
        >
          <Columns className="w-4 h-4" />
          Select All Columns
        </button>
        <div className="flex-1" />
        <div className="flex items-center gap-2">
          {columns.map((col) => (
            <button
              key={col.name}
              onClick={() => setQuery(`SELECT ${col.name} FROM data`)}
              className={`inline-flex items-center gap-1 px-2 py-1 text-xs rounded ${getTypeColor(col.type)}`}
            >
              {col.name}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border-b border-red-500/30">
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}

      {executionTime !== null && (
        <div className="flex items-center gap-4 p-4 border-b border-slate-700 text-sm text-slate-400">
          <div className="flex items-center gap-1">
            <Clock className="w-4 h-4" />
            Executed in {executionTime.toFixed(2)}ms
          </div>
          <div>
            {results?.length ?? 0} rows returned
          </div>
        </div>
      )}

      <div className="flex-1 overflow-auto">
        {results && results.length > 0 ? (
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-slate-800">
              <tr>
                {Object.keys(results[0]).map((col) => (
                  <th
                    key={col}
                    className="px-4 py-3 text-left font-medium text-slate-300 border-b border-slate-700"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {results.map((row, idx) => (
                <tr
                  key={idx}
                  className="hover:bg-slate-800/50 border-b border-slate-800"
                >
                  {Object.values(row).map((value, vidx) => (
                    <td
                      key={vidx}
                      className="px-4 py-2 text-slate-400 truncate max-w-xs"
                    >
                      {value === null ? (
                        <span className="text-slate-600 italic">null</span>
                      ) : typeof value === 'object' ? (
                        JSON.stringify(value)
                      ) : (
                        String(value)
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : results && results.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            Query returned no results
          </div>
        ) : (
          <div className="p-8 text-center text-slate-500">
            Run a query to see results
          </div>
        )}
      </div>
    </div>
  );
}
