import { useState, useMemo, useCallback, useRef, memo } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import ReactECharts from 'echarts-for-react';
import {
  Search,
  X,
  GripVertical,
  Hash,
  Type,
  Calendar,
  CheckCircle,
  Sigma,
  Filter,
  Table,
  BarChart3,
  PieChart,
  LineChart,
  Settings,
  Download,
  Rows,
} from 'lucide-react';
import { useAnalytics } from '@/hooks/useAnalytics';

export type AggregationType = 'sum' | 'count' | 'avg' | 'min' | 'max';

export interface PivotField {
  name: string;
  type: 'numeric' | 'text' | 'date' | 'boolean';
}

export interface PivotConfig {
  rows: PivotField[];
  columns: PivotField[];
  values: { field: PivotField; aggregation: AggregationType }[];
  filters: PivotField[];
}

export interface FilterConfig {
  field: string;
  values: string[];
  exclude: boolean;
}

type DataType = 'numeric' | 'text' | 'date' | 'boolean';

const typeIcons: Record<DataType, React.ReactNode> = {
  numeric: <Hash className="w-4 h-4 text-blue-500" />,
  text: <Type className="w-4 h-4 text-green-500" />,
  date: <Calendar className="w-4 h-4 text-purple-500" />,
  boolean: <CheckCircle className="w-4 h-4 text-teal-500" />,
};

const aggregations: { value: AggregationType; label: string }[] = [
  { value: 'sum', label: 'Sum' },
  { value: 'count', label: 'Count' },
  { value: 'avg', label: 'Average' },
  { value: 'min', label: 'Min' },
  { value: 'max', label: 'Max' },
];

function aggregate(values: number[], type: AggregationType): number {
  if (values.length === 0) return 0;
  switch (type) {
    case 'sum':
      return values.reduce((a, b) => a + b, 0);
    case 'count':
      return values.length;
    case 'avg':
      return values.reduce((a, b) => a + b, 0) / values.length;
    case 'min':
      return Math.min(...values);
    case 'max':
      return Math.max(...values);
    default:
      return 0;
  }
}

const FieldChip = memo(function FieldChip({ 
  field, 
  onRemove, 
  onAggregationChange, 
  aggregation, 
  showAggregation 
}: { 
  field: PivotField; 
  onRemove: () => void; 
  onAggregationChange?: (agg: AggregationType) => void; 
  aggregation?: AggregationType; 
  showAggregation?: boolean; 
}) {
  return (
    <div className="flex items-center gap-1 px-2 py-1 bg-primary/10 border border-primary/30 rounded text-sm">
      {typeIcons[field.type]}
      <span className="truncate max-w-[100px]">{field.name}</span>
      {showAggregation && onAggregationChange && (
        <select
          value={aggregation}
          onChange={(e) => onAggregationChange(e.target.value as AggregationType)}
          onClick={(e) => e.stopPropagation()}
          className="bg-transparent border-none text-xs p-0 m-0 w-auto"
        >
          {aggregations.map((a) => (
            <option key={a.value} value={a.value}>{a.label}</option>
          ))}
        </select>
      )}
      <button
        onClick={(e) => { e.stopPropagation(); onRemove(); }}
        className="p-0.5 hover:bg-muted rounded"
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );
});

interface DrillThroughModalProps {
  data: Record<string, unknown>[];
  title: string;
  onClose: () => void;
}

function DrillThroughModal({ data, title, onClose }: DrillThroughModalProps) {
  if (data.length === 0) return null;
  const columns = Object.keys(data[0]);
  const parentRef = useRef<HTMLDivElement>(null);
  
  const rowVirtualizer = useVirtualizer({
    count: Math.min(data.length, 100),
    getScrollElement: () => parentRef.current,
    estimateSize: () => 40,
    overscan: 10,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-card border rounded-xl shadow-xl w-[90%] max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="font-semibold">Drill-through: {title}</h3>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-hidden p-4">
          <p className="text-sm text-muted-foreground mb-4">
            Showing {Math.min(data.length, 100)} of {data.length} records
          </p>
          <div className="border rounded-lg overflow-hidden">
            <div className="flex bg-muted border-b">
              {columns.map((col) => (
                <div key={col} className="px-3 py-2 font-medium text-sm flex-shrink-0 w-40 truncate">
                  {col}
                </div>
              ))}
            </div>
            <div ref={parentRef} className="overflow-auto" style={{ maxHeight: '50vh' }}>
              <div
                style={{ height: rowVirtualizer.getTotalSize(), position: 'relative' }}
              >
                {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                  const row = data[virtualRow.index];
                  return (
                    <div
                      key={virtualRow.key}
                      className="absolute top-0 left-0 w-full flex hover:bg-muted/50"
                      style={{ height: virtualRow.size, transform: `translateY(${virtualRow.start}px)` }}
                    >
                      {columns.map((col) => (
                        <div key={col} className="px-3 py-2 text-sm flex-shrink-0 w-40 truncate border-b border-r">
                          {row[col] === null || row[col] === undefined ? 'NULL' : String(row[col])}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PivotTable() {
  const { rows: dataRows, columns: allColumns, columnTypes } = useAnalytics();
  const [config, setConfig] = useState<PivotConfig>({
    rows: [],
    columns: [],
    values: [],
    filters: [],
  });
  const [filters, setFilters] = useState<FilterConfig[]>([]);
  const [showFieldList, setShowFieldList] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [drillData, setDrillData] = useState<{ data: Record<string, unknown>[]; title: string } | null>(null);
  const [chartType, setChartType] = useState<'table' | 'bar' | 'line' | 'pie'>('table');
  const tableContainerRef = useRef<HTMLDivElement>(null);

  const availableFields = useMemo((): PivotField[] => {
    return allColumns
      .filter((col) => {
        if (!searchTerm) return true;
        return col.toLowerCase().includes(searchTerm.toLowerCase());
      })
      .map((name) => ({
        name,
        type: (columnTypes[name] || 'text') as DataType,
      }));
  }, [allColumns, columnTypes, searchTerm]);

  const addFieldToArea = useCallback((field: PivotField, area: keyof PivotConfig) => {
    setConfig((prev) => {
      const fieldExists = prev[area].some((f) => f.name === field.name);
      if (fieldExists) return prev;
      return { ...prev, [area]: [...prev[area], field] };
    });
    if (area === 'values' && field.type === 'numeric') {
      setConfig((prev) => ({
        ...prev,
        values: [...prev.values, { field, aggregation: 'sum' as AggregationType }],
      }));
    }
  }, []);

  const removeFieldFromArea = useCallback((fieldName: string, area: keyof PivotConfig) => {
    setConfig((prev) => ({
      ...prev,
      [area]: area === 'values'
        ? prev.values.filter((v) => v.field.name !== fieldName)
        : prev[area].filter((f) => f.name !== fieldName),
    }));
  }, []);

  const updateAggregation = useCallback((fieldName: string, agg: AggregationType) => {
    setConfig((prev) => ({
      ...prev,
      values: prev.values.map((v) =>
        v.field.name === fieldName ? { ...v, aggregation: agg } : v
      ),
    }));
  }, []);

  const handleFieldClick = useCallback((field: PivotField) => {
    if (field.type === 'numeric') {
      addFieldToArea(field, 'values');
    } else {
      addFieldToArea(field, 'rows');
    }
  }, [addFieldToArea]);

  const pivotData = useMemo(() => {
    if (config.values.length === 0) return { headers: [], rows: [], allRowKeys: [] };
    
    let filteredData = [...dataRows];
    
    for (const filter of filters) {
      if (filter.values.length > 0) {
        filteredData = filteredData.filter((row) => {
          const val = String(row[filter.field] ?? '');
          const isIncluded = filter.values.includes(val);
          return filter.exclude ? !isIncluded : isIncluded;
        });
      }
    }
    
    const rowGroups = new Map<string, Record<string, unknown>[]>();
    
    const getKey = (fields: PivotField[], row: Record<string, unknown>) => {
      return fields.map((f) => String(row[f.name] ?? '(empty)')).join('|');
    };
    
    for (const row of filteredData) {
      const rk = config.rows.length > 0 ? getKey(config.rows, row) : '__all__';
      const ck = config.columns.length > 0 ? getKey(config.columns, row) : '__all__';
      const groupKey = `${rk}::${ck}`;
      
      if (!rowGroups.has(groupKey)) {
        rowGroups.set(groupKey, []);
      }
      rowGroups.get(groupKey)!.push(row);
    }
    
    const uniqueRowKeys = [...new Set([...rowGroups.keys()].map((k) => k.split('::')[0]))];
    const uniqueColKeys = [...new Set([...rowGroups.keys()].map((k) => k.split('::')[1]))];
    
    const headers = config.columns.length > 0 ? uniqueColKeys : ['Values'];
    const pivotRows = uniqueRowKeys.map((rk) => {
      const row: Record<string, unknown> = {};
      config.rows.forEach((field, i) => {
        row[field.name] = rk.split('|')[i] || '(empty)';
      });
      
      for (const colKey of headers) {
        const groupKey = `${rk}::${colKey}`;
        const groupData = rowGroups.get(groupKey) || [];
        
        for (const { field, aggregation } of config.values) {
          const values = groupData.map((r) => Number(r[field.name])).filter((v) => !isNaN(v));
          row[`${colKey}|${field.name}|${aggregation}`] = aggregate(values, aggregation);
        }
      }
      
      return row;
    });
    
    return { headers, rows: pivotRows, allRowKeys: uniqueRowKeys };
  }, [dataRows, config, filters]);

  const rowVirtualizer = useVirtualizer({
    count: pivotData.rows.length,
    getScrollElement: () => tableContainerRef.current,
    estimateSize: () => 40,
    overscan: 20,
  });

  const handleCellDoubleClick = useCallback((row: Record<string, unknown>, key: string) => {
    const rowKeys = config.rows.map((f) => row[f.name]);
    const filteredRows = dataRows.filter((r) => {
      return config.rows.every((f, i) => String(r[f.name]) === String(rowKeys[i]));
    });
    setDrillData({ data: filteredRows, title: key });
  }, [dataRows, config.rows]);

  const formatValue = (value: unknown): string => {
    if (typeof value === 'number') {
      return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
    }
    return String(value);
  };

  const chartOption = useMemo(() => {
    if (pivotData.rows.length === 0 || config.values.length === 0) return null;
    
    const firstValue = config.values[0];
    const fieldName = firstValue.field.name;
    const agg = firstValue.aggregation;
    
    const categories = pivotData.rows.map(r => {
      if (config.rows.length > 0) {
        return config.rows.map(f => String(r[f.name])).join(' | ');
      }
      return 'Total';
    });
    
    const values = pivotData.rows.map(r => {
      const key = `${pivotData.headers[0]}|${fieldName}|${agg}`;
      return Number(r[key]) || 0;
    });

    if (chartType === 'pie') {
      return {
        tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
        series: [{
          type: 'pie',
          radius: ['40%', '70%'],
          data: categories.map((cat, i) => ({ name: cat, value: values[i] })),
          emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0, 0, 0, 0.5)' } },
          label: { formatter: '{b}: {d}%' },
        }],
      };
    }

    if (chartType === 'line') {
      return {
        tooltip: { trigger: 'axis' },
        grid: { left: '3%', right: '4%', bottom: '10%', containLabel: true },
        xAxis: { type: 'category', data: categories, axisLabel: { rotate: 30, fontSize: 10 } },
        yAxis: { type: 'value' },
        series: [{
          type: 'line',
          data: values,
          smooth: true,
          areaStyle: { opacity: 0.3 },
          label: { show: false },
        }],
      };
    }

    return {
      tooltip: { trigger: 'axis' },
      grid: { left: '3%', right: '4%', bottom: '10%', containLabel: true },
      xAxis: { type: 'category', data: categories, axisLabel: { rotate: 30, fontSize: 10 } },
      yAxis: { type: 'value' },
      series: [{
        type: 'bar',
        data: values,
        barWidth: '60%',
        label: { show: true, position: 'top', fontSize: 10 },
        itemStyle: { borderRadius: [4, 4, 0, 0] },
      }],
    };
  }, [pivotData, config, chartType]);

  if (allColumns.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        Load a file to use the Pivot Table
      </div>
    );
  }

  return (
    <div className="flex h-full">
      {showFieldList && (
        <div className="w-72 border-r bg-card flex flex-col">
          <div className="p-3 border-b">
            <h3 className="font-semibold text-sm mb-2">Field List</h3>
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search fields..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-2 py-1.5 text-sm bg-background border rounded"
              />
            </div>
          </div>
          
          <div className="flex-1 overflow-auto p-2">
            <div className="text-xs font-medium text-muted-foreground mb-2">All Fields</div>
            <div className="space-y-1">
              {availableFields.map((field) => (
                <button
                  key={field.name}
                  onClick={() => handleFieldClick(field)}
                  className="w-full flex items-center gap-2 px-2 py-1.5 text-sm hover:bg-muted rounded text-left"
                >
                  <GripVertical className="w-3 h-3 text-muted-foreground" />
                  {typeIcons[field.type]}
                  <span className="truncate">{field.name}</span>
                </button>
              ))}
            </div>
          </div>
          
          <div className="p-3 border-t space-y-3 max-h-64 overflow-auto">
            {config.filters.length > 0 && (
              <div>
                <div className="text-xs font-medium text-muted-foreground mb-2">Filters</div>
                <div className="flex flex-wrap gap-1">
                  {config.filters.map((field) => (
                    <FieldChip
                      key={field.name}
                      field={field}
                      onRemove={() => removeFieldFromArea(field.name, 'filters')}
                    />
                  ))}
                </div>
              </div>
            )}
            
            {config.rows.length > 0 && (
              <div>
                <div className="text-xs font-medium text-muted-foreground mb-2">Rows</div>
                <div className="flex flex-wrap gap-1">
                  {config.rows.map((field) => (
                    <FieldChip
                      key={field.name}
                      field={field}
                      onRemove={() => removeFieldFromArea(field.name, 'rows')}
                    />
                  ))}
                </div>
              </div>
            )}
            
            {config.columns.length > 0 && (
              <div>
                <div className="text-xs font-medium text-muted-foreground mb-2">Columns</div>
                <div className="flex flex-wrap gap-1">
                  {config.columns.map((field) => (
                    <FieldChip
                      key={field.name}
                      field={field}
                      onRemove={() => removeFieldFromArea(field.name, 'columns')}
                    />
                  ))}
                </div>
              </div>
            )}
            
            {config.values.length > 0 && (
              <div>
                <div className="text-xs font-medium text-muted-foreground mb-2">Values</div>
                <div className="flex flex-wrap gap-1">
                  {config.values.map(({ field, aggregation }) => (
                    <FieldChip
                      key={`${field.name}-${aggregation}`}
                      field={field}
                      aggregation={aggregation}
                      showAggregation
                      onRemove={() => removeFieldFromArea(field.name, 'values')}
                      onAggregationChange={(agg) => updateAggregation(field.name, agg)}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-3 border-b bg-card">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFieldList(!showFieldList)}
              className="p-2 hover:bg-muted rounded"
              title="Toggle Field List"
            >
              <Settings className="w-4 h-4" />
            </button>
            <div className="flex gap-1">
              {([
                { id: 'table', icon: Table, label: 'Table' },
                { id: 'bar', icon: BarChart3, label: 'Bar' },
                { id: 'line', icon: LineChart, label: 'Line' },
                { id: 'pie', icon: PieChart, label: 'Pie' },
              ] as const).map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  onClick={() => setChartType(id)}
                  className={`p-2 rounded ${chartType === id ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
                  title={label}
                >
                  <Icon className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>
          
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Rows className="w-4 h-4" />
            <span>{pivotData.rows.length.toLocaleString()} rows</span>
          </div>
        </div>
        
        <div className="flex-1 overflow-hidden p-4">
          {config.values.length === 0 ? (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              <div className="text-center">
                <Sigma className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium">Click a field to add it</p>
                <p className="text-sm">Numeric fields go to Values, others go to Rows</p>
              </div>
            </div>
          ) : chartType === 'table' ? (
            <div className="h-full flex flex-col" ref={tableContainerRef}>
              <div className="overflow-auto flex-1 border rounded-lg">
                <table className="w-full border-collapse text-sm">
                  <thead className="sticky top-0 bg-muted z-10">
                    <tr>
                      {config.rows.map((field) => (
                        <th key={field.name} className="px-3 py-2 text-left border-b font-medium whitespace-nowrap">
                          {field.name}
                        </th>
                      ))}
                      {config.values.map(({ field, aggregation }) => (
                        <th key={`${field.name}-${aggregation}`} className="px-3 py-2 text-right border-b font-medium whitespace-nowrap">
                          {field.name} ({aggregation})
                        </th>
                      ))}
                    </tr>
                  </thead>
                </table>
                <div style={{ height: rowVirtualizer.getTotalSize(), position: 'relative' }}>
                  {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                    const row = pivotData.rows[virtualRow.index];
                    return (
                      <div
                        key={virtualRow.key}
                        className="absolute top-0 left-0 w-full flex hover:bg-muted/50"
                        style={{ height: virtualRow.size, transform: `translateY(${virtualRow.start}px)` }}
                      >
                        {config.rows.map((field) => (
                          <td key={field.name} className="px-3 py-2 border-b whitespace-nowrap">
                            {formatValue(row[field.name])}
                          </td>
                        ))}
                        {config.values.map(({ field, aggregation }) => {
                          const key = `${field.name}|${aggregation}`;
                          const value = row[key];
                          return (
                            <td
                              key={key}
                              className="px-3 py-2 border-b text-right cursor-pointer hover:bg-primary/10 whitespace-nowrap"
                              onDoubleClick={() => handleCellDoubleClick(row, String(value))}
                            >
                              {typeof value === 'number' ? formatValue(value) : 'N/A'}
                            </td>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center">
              {chartOption ? (
                <ReactECharts option={chartOption} style={{ height: '100%', width: '100%' }} opts={{ renderer: 'canvas' }} />
              ) : (
                <div className="text-muted-foreground">No data to display</div>
              )}
            </div>
          )}
        </div>
      </div>
      
      {drillData && (
        <DrillThroughModal
          data={drillData.data}
          title={drillData.title}
          onClose={() => setDrillData(null)}
        />
      )}
    </div>
  );
}
