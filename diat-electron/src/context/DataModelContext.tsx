import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import type { DataSourceConfig, QueryResult, SavedQuery } from '@/types/datasource.types';

export interface ColumnSchema {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'datetime' | 'unknown';
  nullable: boolean;
  sample?: unknown;
  uniqueCount?: number;
  nullCount?: number;
}

interface DataModel {
  dataSource: DataSourceConfig;
  data: Record<string, unknown>[];
  columns: ColumnSchema[];
  rowCount: number;
  loadedAt: number;
}

interface DataModelContextType {
  dataModel: DataModel | null;
  isLoading: boolean;
  error: string | null;
  loadDataSource: (dataSource: DataSourceConfig, data?: Record<string, unknown>[], columns?: ColumnSchema[]) => Promise<void>;
  executeQuery: (query: string) => Promise<QueryResult>;
  clearDataModel: () => void;
  addSavedQuery: (query: SavedQuery) => void;
  savedQueries: SavedQuery[];
}

const DataModelContext = createContext<DataModelContextType | null>(null);

export function DataModelProvider({ children }: { children: ReactNode }) {
  const [dataModel, setDataModel] = useState<DataModel | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedQueries, setSavedQueries] = useState<SavedQuery[]>([]);

  const inferColumnType = (values: unknown[]): ColumnSchema['type'] => {
    const nonNullValues = values.filter(v => v != null);
    if (nonNullValues.length === 0) return 'unknown';

    const sample = nonNullValues.slice(0, 100);
    
    if (sample.every(v => typeof v === 'number' || (typeof v === 'string' && !isNaN(Number(v))))) {
      return 'number';
    }
    if (sample.every(v => typeof v === 'boolean' || v === 'true' || v === 'false')) {
      return 'boolean';
    }
    if (sample.every(v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v))) {
      return 'date';
    }
    if (sample.every(v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v))) {
      return 'datetime';
    }
    
    return 'string';
  };

  const analyzeColumns = (data: Record<string, unknown>[]): ColumnSchema[] => {
    if (data.length === 0) return [];

    const columnNames = Object.keys(data[0]);
    const nullCounts = new Map<string, number>();
    const uniqueCounts = new Map<string, Set<unknown>>();

    columnNames.forEach(col => {
      nullCounts.set(col, 0);
      uniqueCounts.set(col, new Set());
    });

    data.forEach(row => {
      columnNames.forEach(col => {
        if (row[col] == null) {
          nullCounts.set(col, (nullCounts.get(col) || 0) + 1);
        } else {
          uniqueCounts.get(col)?.add(row[col]);
        }
      });
    });

    return columnNames.map(name => {
      const values = data.map(row => row[name]);
      const nonNullValues = values.filter(v => v != null);
      
      return {
        name,
        type: inferColumnType(nonNullValues.length > 0 ? nonNullValues : values),
        nullable: (nullCounts.get(name) || 0) > 0,
        sample: nonNullValues[0],
        uniqueCount: uniqueCounts.get(name)?.size || 0,
        nullCount: nullCounts.get(name) || 0,
      };
    });
  };

  const loadDataSource = useCallback(async (
    dataSource: DataSourceConfig,
    data?: Record<string, unknown>[],
    columns?: ColumnSchema[]
  ) => {
    setIsLoading(true);
    setError(null);

    try {
      const loadedData = data || [];
      const analyzedColumns = columns || analyzeColumns(loadedData);

      setDataModel({
        dataSource,
        data: loadedData,
        columns: analyzedColumns,
        rowCount: loadedData.length,
        loadedAt: Date.now(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data source');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const executeQuery = useCallback(async (query: string): Promise<QueryResult> => {
    const startTime = performance.now();

    if (!dataModel) {
      throw new Error('No data source loaded');
    }

    await new Promise(resolve => setTimeout(resolve, 100));

    const normalizedQuery = query.toLowerCase().trim();
    let filteredData = [...dataModel.data];

    if (normalizedQuery.startsWith('select')) {
      const whereMatch = query.match(/where\s+(.+?)(?:order\s+by|limit|$)/i);
      if (whereMatch) {
        const condition = whereMatch[1].trim();
        filteredData = filteredData.filter(row => {
          try {
            const [field, ...rest] = condition.split('=');
            const value = rest.join('=').trim().replace(/^['"]|['"]$/g, '');
            return String(row[field.trim()]) === value;
          } catch {
            return true;
          }
        });
      }

      const limitMatch = query.match(/limit\s+(\d+)/i);
      if (limitMatch) {
        filteredData = filteredData.slice(0, parseInt(limitMatch[1], 10));
      }
    }

    const executionTime = performance.now() - startTime;

    return {
      columns: dataModel.columns.map(c => c.name),
      rows: filteredData,
      rowCount: filteredData.length,
      executionTime,
      cached: false,
    };
  }, [dataModel]);

  const clearDataModel = useCallback(() => {
    setDataModel(null);
    setError(null);
  }, []);

  const addSavedQuery = useCallback((query: SavedQuery) => {
    setSavedQueries(prev => [...prev, query]);
  }, []);

  return (
    <DataModelContext.Provider
      value={{
        dataModel,
        isLoading,
        error,
        loadDataSource,
        executeQuery,
        clearDataModel,
        addSavedQuery,
        savedQueries,
      }}
    >
      {children}
    </DataModelContext.Provider>
  );
}

export function useDataModel() {
  const context = useContext(DataModelContext);
  if (!context) {
    throw new Error('useDataModel must be used within a DataModelProvider');
  }
  return context;
}
