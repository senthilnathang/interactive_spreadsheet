import { useState, useMemo, useCallback, useRef } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  ColumnDef,
  flexRender,
  SortingState,
  ColumnFiltersState,
} from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Hash,
  Type,
  Calendar,
  CheckCircle,
  HelpCircle,
  Search,
  Eye,
  EyeOff,
  Database,
  Filter,
  Sigma,
  ChevronDown,
  X,
} from 'lucide-react';
import { useFileStore } from '@/store/fileStore';
import { useDataModel } from '@/context/DataModelContext';
import { detectColumnType } from '@/lib/parser';

type DataType = 'numeric' | 'text' | 'date' | 'boolean' | 'mixed' | 'empty';

const typeIcons: Record<DataType, React.ReactNode> = {
  numeric: <Hash className="w-4 h-4 text-blue-500" />,
  text: <Type className="w-4 h-4 text-green-500" />,
  date: <Calendar className="w-4 h-4 text-purple-500" />,
  boolean: <CheckCircle className="w-4 h-4 text-teal-500" />,
  mixed: <HelpCircle className="w-4 h-4 text-yellow-500" />,
  empty: <HelpCircle className="w-4 h-4 text-gray-400" />,
};

interface DataPreviewProps {
  maxRows?: number;
}

export function DataPreview({ maxRows = 1000 }: DataPreviewProps) {
  const { currentFile, selectedSheet } = useFileStore();
  const { dataModel } = useDataModel();
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [hiddenColumns, setHiddenColumns] = useState<Set<string>>(new Set());
  const [showFirst, setShowFirst] = useState(true);
  const [rangeStart, setRangeStart] = useState(0);
  const [rangeEnd, setRangeEnd] = useState(100);
  const [showFilters, setShowFilters] = useState(false);
  const [summaryColumn, setSummaryColumn] = useState<string | null>(null);
  const [summaryType, setSummaryType] = useState<'count' | 'sum' | 'avg' | 'min' | 'max'>('count');

  const parentRef = useRef<HTMLDivElement>(null);

  const sheetData = useMemo(() => {
    if (!currentFile) return null;
    return (
      currentFile.sheets.find((s: { name: string }) => s.name === selectedSheet) || currentFile.sheets[0]
    );
  }, [currentFile, selectedSheet]);

  const data = useMemo(() => {
    if (dataModel && dataModel.data.length > 0) {
      if (showFirst) {
        return dataModel.data.slice(0, maxRows);
      }
      return dataModel.data.slice(rangeStart, Math.min(rangeEnd, dataModel.data.length));
    }
    if (!sheetData?.data) return [];
    const raw = sheetData.data as Record<string, unknown>[];
    if (showFirst) {
      return raw.slice(0, maxRows);
    }
    return raw.slice(rangeStart, Math.min(rangeEnd, raw.length));
  }, [sheetData, showFirst, maxRows, rangeStart, rangeEnd, dataModel]);

  const totalRows = useMemo(() => {
    if (dataModel && dataModel.data.length > 0) {
      return dataModel.data.length;
    }
    return sheetData?.data?.length || 0;
  }, [sheetData, dataModel]);

  const displayRows = useMemo(() => {
    return dataModel && dataModel.data.length > 0
      ? dataModel.rowCount
      : sheetData?.data?.length || 0;
  }, [sheetData, dataModel]);

  const summaryResult = useMemo(() => {
    if (!summaryColumn || data.length === 0) return null;
    const values = data.map(r => r[summaryColumn]).filter(v => v != null);
    const numValues = values.map(Number).filter(n => !isNaN(n));
    switch (summaryType) {
      case 'count': return values.length;
      case 'sum': return numValues.reduce((a, b) => a + b, 0);
      case 'avg': return numValues.length > 0 ? numValues.reduce((a, b) => a + b, 0) / numValues.length : 0;
      case 'min': return numValues.length > 0 ? Math.min(...numValues) : 0;
      case 'max': return numValues.length > 0 ? Math.max(...numValues) : 0;
    }
  }, [summaryColumn, summaryType, data]);

  const numericColumns = useMemo(() => {
    if (data.length === 0) return [];
    return Object.keys(data[0]).filter(key => {
      const sample = data.slice(0, 20).map(r => r[key]);
      return sample.some(v => typeof v === 'number' || (typeof v === 'string' && !isNaN(Number(v)) && v !== ''));
    });
  }, [data]);

  const allColumns = useMemo(() => {
    if (data.length === 0) return [];
    return Object.keys(data[0]);
  }, [data]);

  const columnDefs = useMemo((): ColumnDef<Record<string, unknown>>[] => {
    if (data.length === 0) return [];
    const keys = Object.keys(data[0]);
    
    return keys.map((key) => {
      const values = data.map((row: Record<string, unknown>) => row[key]);
      const type = detectColumnType(values as unknown[]);
      
      return {
        id: key,
        accessorKey: key,
        header: () => (
          <div className="flex items-center gap-2">
            {typeIcons[type]}
            <span className="font-medium">{key}</span>
          </div>
        ),
        cell: (info) => {
          const value = info.getValue();
          if (value === null || value === undefined || value === '') {
            return (
              <span className="bg-destructive/20 text-destructive px-1 rounded">
                NULL
              </span>
            );
          }
          return String(value);
        },
        enableSorting: true,
        enableFiltering: true,
      };
    });
  }, [data]);

  const table = useReactTable({
    data,
    columns: columnDefs,
    state: {
      sorting,
      columnFilters,
      columnVisibility: Object.fromEntries(
        [...hiddenColumns].map((col) => [col, false])
      ),
    },
    onSortingChange: (updater) => {
      setSorting(updater as SortingState);
    },
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  const { rows } = table.getRowModel();

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 36,
    overscan: 10,
  });

  const toggleColumnVisibility = useCallback((columnId: string) => {
    setHiddenColumns((prev) => {
      const next = new Set(prev);
      if (next.has(columnId)) {
        next.delete(columnId);
      } else {
        next.add(columnId);
      }
      return next;
    });
  }, []);

  const SortIcon = ({ column }: { column: string }) => {
    const sort = sorting.find((s) => s.id === column);
    if (!sort) return <ArrowUpDown className="w-4 h-4 opacity-50" />;
    return sort.desc ? (
      <ArrowDown className="w-4 h-4" />
    ) : (
      <ArrowUp className="w-4 h-4" />
    );
  };

  if (!sheetData && !dataModel) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        No data loaded. Connect a database or upload a file to get started.
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Metabase-style action toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b bg-card">
        <div className="flex items-center gap-2">
          {/* Filter toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
              showFilters || columnFilters.length > 0
                ? 'bg-primary/10 text-primary border-primary/30'
                : 'text-muted-foreground border-border hover:bg-muted hover:text-foreground'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            Filter
            {columnFilters.length > 0 && (
              <span className="ml-0.5 px-1.5 py-0.5 text-[10px] bg-primary text-primary-foreground rounded-full">
                {columnFilters.length}
              </span>
            )}
          </button>

          {/* Summarize */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setSummaryColumn(summaryColumn ? null : (allColumns[0] || null))}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                summaryColumn
                  ? 'bg-green-500/10 text-green-500 border-green-500/30'
                  : 'text-muted-foreground border-border hover:bg-muted hover:text-foreground'
              }`}
            >
              <Sigma className="w-3.5 h-3.5" />
              Summarize
            </button>
          </div>

          {/* Row range selector */}
          <div className="flex items-center gap-1 ml-2">
            <button
              onClick={() => setShowFirst(true)}
              className={`px-2.5 py-1.5 text-xs rounded-lg transition-colors ${
                showFirst ? 'bg-muted text-foreground font-medium' : 'text-muted-foreground hover:bg-muted/50'
              }`}
            >
              First 1K
            </button>
            <button
              onClick={() => setShowFirst(false)}
              className={`px-2.5 py-1.5 text-xs rounded-lg transition-colors ${
                !showFirst ? 'bg-muted text-foreground font-medium' : 'text-muted-foreground hover:bg-muted/50'
              }`}
            >
              Range
            </button>
            {!showFirst && (
              <div className="flex items-center gap-1.5 ml-1">
                <input
                  type="number"
                  value={rangeStart}
                  onChange={(e) => setRangeStart(Number(e.target.value))}
                  className="w-20 px-2 py-1 text-xs bg-background border rounded-md"
                  placeholder="Start"
                />
                <span className="text-xs text-muted-foreground">-</span>
                <input
                  type="number"
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(Number(e.target.value))}
                  className="w-20 px-2 py-1 text-xs bg-background border rounded-md"
                  placeholder="End"
                />
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span>{rows.length.toLocaleString()} of {totalRows.toLocaleString()} rows</span>
          <span>&middot;</span>
          <span>{allColumns.length} columns</span>
        </div>
      </div>

      {/* Summarize panel */}
      {summaryColumn && (
        <div className="flex items-center gap-3 px-4 py-2.5 border-b bg-green-500/5">
          <span className="text-xs text-muted-foreground">Summarize:</span>
          <select
            value={summaryType}
            onChange={e => setSummaryType(e.target.value as any)}
            className="text-xs px-2 py-1 bg-background border rounded-md"
          >
            <option value="count">Count</option>
            <option value="sum">Sum</option>
            <option value="avg">Average</option>
            <option value="min">Min</option>
            <option value="max">Max</option>
          </select>
          <span className="text-xs text-muted-foreground">of</span>
          <select
            value={summaryColumn}
            onChange={e => setSummaryColumn(e.target.value)}
            className="text-xs px-2 py-1 bg-background border rounded-md max-w-[200px]"
          >
            {(summaryType === 'count' ? allColumns : numericColumns).map(col => (
              <option key={col} value={col}>{col}</option>
            ))}
          </select>
          <span className="text-xs font-mono font-bold text-green-500">
            = {typeof summaryResult === 'number' ? summaryResult.toLocaleString(undefined, { maximumFractionDigits: 2 }) : summaryResult}
          </span>
          <button onClick={() => setSummaryColumn(null)} className="p-0.5 hover:bg-muted rounded ml-auto">
            <X className="w-3.5 h-3.5 text-muted-foreground" />
          </button>
        </div>
      )}

      <div className="flex-1 overflow-auto" ref={parentRef}>
        <table className="w-full border-collapse">
          <thead className="sticky top-0 z-10 bg-muted/95 backdrop-blur">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const isHidden = hiddenColumns.has(header.id);
                  return (
                    <th
                      key={header.id}
                      className="px-4 py-2 text-left border-b"
                      style={{ minWidth: 120 }}
                    >
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() =>
                                header.column.getToggleSortingHandler()?.(
                                  header.getContext()
                                )
                              }
                              className="p-1 hover:bg-background rounded"
                            >
                              <SortIcon column={header.id} />
                            </button>
                            <button
                              onClick={() => toggleColumnVisibility(header.id)}
                              className="p-1 hover:bg-background rounded"
                            >
                              {isHidden ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>
                        {showFilters && (
                        <div className="relative">
                          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
                          <input
                            type="text"
                            placeholder="Filter..."
                            value={(header.column.getFilterValue() as string) || ''}
                            onChange={(e) =>
                              header.column.setFilterValue(e.target.value)
                            }
                            className="w-full pl-7 pr-2 py-1 text-xs bg-background border rounded"
                          />
                        </div>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {virtualizer.getVirtualItems().map((virtualRow) => {
              const row = rows[virtualRow.index];
              return (
                <tr
                  key={row.id}
                  className="border-b hover:bg-muted/50 transition-colors"
                  style={{ height: 36 }}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      className="px-4 py-1 text-sm border-r"
                      style={{ minWidth: 120 }}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
