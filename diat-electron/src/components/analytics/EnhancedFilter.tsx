import { useState, useCallback, useMemo, useRef, useEffect, memo } from 'react';
import {
  Filter,
  Search,
  X,
  ChevronDown,
  Check,
  CheckSquare,
  Square,
  Calendar,
  ArrowUpDown,
  Hash,
  Type,
  ListFilter,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';

export type FilterType = 'checkbox' | 'search' | 'dateRange' | 'numberRange' | 'topBottom';

export interface FilterConfig {
  id: string;
  column: string;
  type: FilterType;
  values?: string[];
  selectedValues: Set<string>;
  searchTerm?: string;
  exclude: boolean;
  minValue?: number;
  maxValue?: number;
  topBottomN?: number;
  topBottomType?: 'top' | 'bottom';
  topBottomBy?: 'value' | 'percent';
}

interface EnhancedFilterProps {
  columns: string[];
  columnTypes: Record<string, string>;
  data: Record<string, unknown>[];
  onFilterChange?: (filters: FilterConfig[], filteredData: Record<string, unknown>[]) => void;
}

function FilterDropdown({
  filter,
  allValues,
  onChange,
  onClose,
}: {
  filter: FilterConfig;
  allValues: string[];
  onChange: (filter: FilterConfig) => void;
  onClose: () => void;
}) {
  const [searchTerm, setSearchTerm] = useState(filter.searchTerm || '');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const filteredValues = useMemo(() => {
    if (!searchTerm) return allValues;
    return allValues.filter(v => String(v).toLowerCase().includes(searchTerm.toLowerCase()));
  }, [allValues, searchTerm]);

  const selectedCount = filter.selectedValues.size;
  const totalCount = allValues.length;

  const toggleValue = useCallback((value: string) => {
    const newSelected = new Set(filter.selectedValues);
    if (newSelected.has(value)) {
      newSelected.delete(value);
    } else {
      newSelected.add(value);
    }
    onChange({ ...filter, selectedValues: newSelected, searchTerm });
  }, [filter, onChange, searchTerm]);

  const selectAll = useCallback(() => {
    onChange({ ...filter, selectedValues: new Set(allValues), searchTerm });
  }, [filter, onChange, allValues, searchTerm]);

  const selectNone = useCallback(() => {
    onChange({ ...filter, selectedValues: new Set(), searchTerm });
  }, [filter, onChange, searchTerm]);

  const toggleExclude = useCallback(() => {
    onChange({ ...filter, exclude: !filter.exclude });
  }, [filter, onChange]);

  return (
    <div
      ref={ref}
      className="absolute top-full left-0 mt-1 w-72 bg-card border rounded-lg shadow-xl z-50"
    >
      <div className="p-3 border-b space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Filter by {filter.column}</span>
          <button
            onClick={toggleExclude}
            className={`text-xs px-2 py-1 rounded ${filter.exclude ? 'bg-destructive/10 text-destructive' : 'bg-muted'}`}
          >
            {filter.exclude ? 'Excluding' : 'Including'}
          </button>
        </div>
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search..."
            className="w-full pl-8 pr-3 py-1.5 border rounded text-sm bg-background"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-2 top-1/2 -translate-y-1/2"
            >
              <X className="w-3 h-3 text-muted-foreground" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between px-3 py-2 border-b bg-muted/50">
        <div className="text-xs text-muted-foreground">
          {selectedCount} of {totalCount} selected
        </div>
        <div className="flex gap-2">
          <button onClick={selectAll} className="text-xs hover:underline">All</button>
          <button onClick={selectNone} className="text-xs hover:underline">None</button>
        </div>
      </div>

      <div className="max-h-64 overflow-auto p-2">
        {filteredValues.length === 0 ? (
          <div className="text-center py-4 text-sm text-muted-foreground">
            No matching values
          </div>
        ) : (
          <div className="space-y-0.5">
            {filteredValues.map((value) => {
              const isSelected = filter.selectedValues.has(value);
              const count = 0;
              
              return (
                <button
                  key={value}
                  onClick={() => toggleValue(value)}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-sm hover:bg-muted ${
                    isSelected ? 'bg-primary/10' : ''
                  }`}
                >
                  {isSelected ? (
                    <CheckSquare className="w-4 h-4 text-primary" />
                  ) : (
                    <Square className="w-4 h-4 text-muted-foreground" />
                  )}
                  <span className="flex-1 text-left truncate">{value || '(empty)'}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="p-3 border-t bg-muted/50">
        <button
          onClick={onClose}
          className="w-full px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm hover:bg-primary/90"
        >
          Apply ({selectedCount})
        </button>
      </div>
    </div>
  );
}

function RangeFilter({
  filter,
  minVal,
  maxVal,
  onChange,
  onClose,
}: {
  filter: FilterConfig;
  minVal: number;
  maxVal: number;
  onChange: (filter: FilterConfig) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="absolute top-full left-0 mt-1 w-72 bg-card border rounded-lg shadow-xl z-50 p-4 space-y-4"
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">Filter by {filter.column}</span>
        <button onClick={onClose} className="p-1 hover:bg-muted rounded">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-3">
        <div>
          <label className="text-xs text-muted-foreground block mb-1">Minimum</label>
          <input
            type="number"
            value={filter.minValue ?? minVal}
            onChange={(e) => onChange({ ...filter, minValue: Number(e.target.value) })}
            min={minVal}
            max={filter.maxValue ?? maxVal}
            className="w-full px-3 py-2 border rounded-lg bg-background text-sm"
          />
        </div>

        <div>
          <label className="text-xs text-muted-foreground block mb-1">Maximum</label>
          <input
            type="number"
            value={filter.maxValue ?? maxVal}
            onChange={(e) => onChange({ ...filter, maxValue: Number(e.target.value) })}
            min={filter.minValue ?? minVal}
            max={maxVal}
            className="w-full px-3 py-2 border rounded-lg bg-background text-sm"
          />
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => onChange({ ...filter, minValue: minVal, maxValue: maxVal })}
            className="flex-1 px-3 py-2 border rounded-lg text-sm hover:bg-muted"
          >
            Reset
          </button>
          <button
            onClick={onClose}
            className="flex-1 px-3 py-2 bg-primary text-primary-foreground rounded-lg text-sm hover:bg-primary/90"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}

function DateRangeFilter({
  filter,
  onChange,
  onClose,
}: {
  filter: FilterConfig;
  onChange: (filter: FilterConfig) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="absolute top-full left-0 mt-1 w-72 bg-card border rounded-lg shadow-xl z-50 p-4 space-y-4"
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">Filter by {filter.column}</span>
        <button onClick={onClose} className="p-1 hover:bg-muted rounded">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-3">
        <div>
          <label className="text-xs text-muted-foreground block mb-1">From Date</label>
          <input
            type="date"
            value={filter.minValue ? new Date(filter.minValue).toISOString().split('T')[0] : ''}
            onChange={(e) => onChange({ ...filter, minValue: e.target.value ? new Date(e.target.value).getTime() : undefined })}
            className="w-full px-3 py-2 border rounded-lg bg-background text-sm"
          />
        </div>

        <div>
          <label className="text-xs text-muted-foreground block mb-1">To Date</label>
          <input
            type="date"
            value={filter.maxValue ? new Date(filter.maxValue).toISOString().split('T')[0] : ''}
            onChange={(e) => onChange({ ...filter, maxValue: e.target.value ? new Date(e.target.value).getTime() : undefined })}
            className="w-full px-3 py-2 border rounded-lg bg-background text-sm"
          />
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => onChange({ ...filter, minValue: undefined, maxValue: undefined })}
            className="flex-1 px-3 py-2 border rounded-lg text-sm hover:bg-muted"
          >
            Clear
          </button>
          <button
            onClick={onClose}
            className="flex-1 px-3 py-2 bg-primary text-primary-foreground rounded-lg text-sm hover:bg-primary/90"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}

export const EnhancedFilter = memo(function EnhancedFilter({
  columns,
  columnTypes,
  data,
  onFilterChange,
}: EnhancedFilterProps) {
  const [filters, setFilters] = useState<FilterConfig[]>([]);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);

  const getColumnValues = useCallback((column: string): string[] => {
    const values = new Set<string>();
    data.forEach(row => {
      const val = row[column];
      if (val !== null && val !== undefined) {
        values.add(String(val));
      }
    });
    return Array.from(values).sort();
  }, [data]);

  const getColumnStats = useCallback((column: string): { min: number; max: number } => {
    const values = data
      .map(r => Number(r[column]))
      .filter(v => !isNaN(v));
    
    return {
      min: Math.min(...values),
      max: Math.max(...values),
    };
  }, [data]);

  const addFilter = useCallback((column: string) => {
    const type = columnTypes[column];
    let filterType: FilterType = 'checkbox';
    
    if (type === 'numeric') {
      filterType = 'numberRange';
    } else if (type === 'date') {
      filterType = 'dateRange';
    }

    const filter: FilterConfig = {
      id: `filter-${Date.now()}`,
      column,
      type: filterType,
      selectedValues: new Set(),
      exclude: false,
    };

    setFilters(prev => [...prev, filter]);
    setActiveFilter(filter.id);
  }, [columnTypes]);

  const updateFilter = useCallback((updated: FilterConfig) => {
    setFilters(prev => prev.map(f => f.id === updated.id ? updated : f));
  }, []);

  const removeFilter = useCallback((id: string) => {
    setFilters(prev => prev.filter(f => f.id !== id));
    if (activeFilter === id) setActiveFilter(null);
  }, [activeFilter]);

  const filteredData = useMemo(() => {
    if (filters.length === 0) return data;

    return data.filter(row => {
      return filters.every(filter => {
        const value = row[filter.column];

        if (filter.type === 'checkbox') {
          if (filter.selectedValues.size === 0) return true;
          const strVal = value !== null && value !== undefined ? String(value) : '';
          const isIncluded = filter.selectedValues.has(strVal);
          return filter.exclude ? !isIncluded : isIncluded;
        }

        if (filter.type === 'numberRange') {
          const numVal = Number(value);
          if (isNaN(numVal)) return true;
          
          const minOk = filter.minValue === undefined || numVal >= filter.minValue;
          const maxOk = filter.maxValue === undefined || numVal <= filter.maxValue;
          
          return filter.exclude ? !(minOk && maxOk) : (minOk && maxOk);
        }

        if (filter.type === 'dateRange') {
          const dateVal = new Date(String(value)).getTime();
          if (isNaN(dateVal)) return true;
          
          const minOk = filter.minValue === undefined || dateVal >= filter.minValue;
          const maxOk = filter.maxValue === undefined || dateVal <= filter.maxValue;
          
          return filter.exclude ? !(minOk && maxOk) : (minOk && maxOk);
        }

        return true;
      });
    });
  }, [data, filters]);

  useEffect(() => {
    onFilterChange?.(filters, filteredData);
  }, [filters, filteredData, onFilterChange]);

  const getFilterIcon = (type: FilterType) => {
    switch (type) {
      case 'checkbox': return <ListFilter className="w-4 h-4" />;
      case 'numberRange': return <Hash className="w-4 h-4" />;
      case 'dateRange': return <Calendar className="w-4 h-4" />;
      default: return <Filter className="w-4 h-4" />;
    }
  };

  const activeFilterConfig = filters.find(f => f.id === activeFilter);

  return (
    <div className="bg-card border rounded-lg p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-5 h-5 text-primary" />
          <h3 className="font-semibold">Filters</h3>
        </div>
        <div className="relative">
          <select
            onChange={(e) => {
              if (e.target.value) addFilter(e.target.value);
              e.target.value = '';
            }}
            className="px-3 py-1.5 border rounded-lg text-sm bg-background appearance-none pr-8 cursor-pointer"
            value=""
          >
            <option value="">Add Filter...</option>
            {columns.map(col => (
              <option key={col} value={col}>{col}</option>
            ))}
          </select>
        </div>
      </div>

      {filters.length === 0 && (
        <div className="text-center py-6 text-muted-foreground">
          <Filter className="w-10 h-10 mx-auto mb-2 opacity-50" />
          <p>No filters applied</p>
          <p className="text-sm">Select a column to add a filter</p>
        </div>
      )}

      {filters.length > 0 && (
        <div className="space-y-2">
          {filters.map((filter) => (
            <div
              key={filter.id}
              className={`relative flex items-center justify-between p-3 rounded-lg border transition-colors ${
                activeFilter === filter.id ? 'border-primary bg-primary/5' : 'border-transparent bg-muted'
              }`}
            >
              <button
                onClick={() => setActiveFilter(activeFilter === filter.id ? null : filter.id)}
                className="flex items-center gap-3 flex-1"
              >
                {getFilterIcon(filter.type)}
                <div className="text-left">
                  <div className="text-sm font-medium">{filter.column}</div>
                  <div className="text-xs text-muted-foreground">
                    {filter.type === 'checkbox' && (
                      filter.selectedValues.size > 0 
                        ? `${filter.selectedValues.size} selected${filter.exclude ? ' (exclude)' : ''}`
                        : 'All values'
                    )}
                    {filter.type === 'numberRange' && (
                      filter.minValue !== undefined || filter.maxValue !== undefined
                        ? `${filter.minValue ?? '-'} to ${filter.maxValue ?? '-'}`
                        : 'All values'
                    )}
                    {filter.type === 'dateRange' && (
                      filter.minValue !== undefined || filter.maxValue !== undefined
                        ? `${filter.minValue ? new Date(filter.minValue).toLocaleDateString() : '-'} to ${filter.maxValue ? new Date(filter.maxValue).toLocaleDateString() : '-'}`
                        : 'All values'
                    )}
                  </div>
                </div>
                <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${activeFilter === filter.id ? 'rotate-180' : ''}`} />
              </button>
              <button
                onClick={() => removeFilter(filter.id)}
                className="p-1.5 hover:bg-destructive/10 rounded text-destructive ml-2"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              {activeFilter === filter.id && (
                filter.type === 'checkbox' ? (
                  <FilterDropdown
                    filter={filter}
                    allValues={getColumnValues(filter.column)}
                    onChange={updateFilter}
                    onClose={() => setActiveFilter(null)}
                  />
                ) : filter.type === 'numberRange' ? (
                  <RangeFilter
                    filter={filter}
                    minVal={getColumnStats(filter.column).min}
                    maxVal={getColumnStats(filter.column).max}
                    onChange={updateFilter}
                    onClose={() => setActiveFilter(null)}
                  />
                ) : filter.type === 'dateRange' ? (
                  <DateRangeFilter
                    filter={filter}
                    onChange={updateFilter}
                    onClose={() => setActiveFilter(null)}
                  />
                ) : null
              )}
            </div>
          ))}
        </div>
      )}

      {filters.length > 0 && (
        <div className="text-sm text-muted-foreground text-center pt-2 border-t">
          Showing {filteredData.length.toLocaleString()} of {data.length.toLocaleString()} rows
        </div>
      )}
    </div>
  );
});
