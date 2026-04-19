import React, { useState, useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import {
  Table,
  ArrowRightLeft,
  GitMerge,
  Columns,
  Plus,
  Trash2,
  Play,
  RotateCcw,
  Filter,
  Group,
  Calculator,
  X,
} from 'lucide-react';
import { useAnalytics } from '@/hooks/useAnalytics';
import { useFileStore } from '@/store/fileStore';

type TransformationType = 'pivot' | 'unpivot' | 'merge' | 'calculated' | 'filter' | 'group';

interface Transformation {
  id: string;
  type: TransformationType;
  config: Record<string, unknown>;
}

function generateId(): string {
  return Math.random().toString(36).substr(2, 9);
}

function applyPivot(data: Record<string, unknown>[], config: Record<string, unknown>): Record<string, unknown>[] {
  const { rows, columns, values, aggregation } = config as {
    rows: string;
    columns: string;
    values: string;
    aggregation: 'sum' | 'count' | 'avg' | 'min' | 'max';
  };

  const grouped: Record<string, number[]> = {};
  
  data.forEach(row => {
    const key = String(row[rows] ?? 'null');
    if (!grouped[key]) grouped[key] = [];
    const val = Number(row[values]);
    if (!isNaN(val)) grouped[key].push(val);
  });

  const result: Record<string, unknown>[] = [];
  Object.entries(grouped).forEach(([key, values]) => {
    const row: Record<string, unknown> = { [rows]: key };
    
    switch (aggregation) {
      case 'sum': row[values[0] ? `${values}_sum` : `${values}_sum`] = values.reduce((a, b) => a + b, 0); break;
      case 'count': row[`${values}_count`] = values.length; break;
      case 'avg': row[`${values}_avg`] = values.reduce((a, b) => a + b, 0) / values.length; break;
      case 'min': row[`${values}_min`] = Math.min(...values); break;
      case 'max': row[`${values}_max`] = Math.max(...values); break;
    }
    
    result.push(row);
  });

  return result;
}

function applyUnpivot(data: Record<string, unknown>[], config: Record<string, unknown>): Record<string, unknown>[] {
  const { columns, variableName, valueName } = config as {
    columns: string[];
    variableName: string;
    valueName: string;
  };

  const result: Record<string, unknown>[] = [];

  data.forEach(row => {
    const baseRow: Record<string, unknown> = {};
    Object.keys(row).forEach(key => {
      if (!columns.includes(key)) {
        baseRow[key] = row[key];
      }
    });

    columns.forEach(col => {
      if (row[col] !== null && row[col] !== undefined) {
        result.push({
          ...baseRow,
          [variableName]: col,
          [valueName]: row[col],
        });
      }
    });
  });

  return result;
}

function applyCalculatedColumn(data: Record<string, unknown>[], config: Record<string, unknown>): Record<string, unknown>[] {
  const { name, formula, sourceColumns } = config as {
    name: string;
    formula: string;
    sourceColumns: string[];
  };

  const result = data.map(row => {
    const newRow = { ...row };
    
    const colValues: Record<string, number> = {};
    sourceColumns.forEach(col => {
      const val = Number(row[col]);
      colValues[col] = isNaN(val) ? 0 : val;
    });

    try {
      const sanitized = formula.replace(/[a-zA-Z_][a-zA-Z0-9_]*/g, (match) => {
        return colValues[match] !== undefined ? String(colValues[match]) : match;
      });
      
      const result2 = Function('"use strict"; return (' + sanitized + ')')();
      newRow[name] = result2;
    } catch {
      newRow[name] = null;
    }

    return newRow;
  });

  return result;
}

function applyFilter(data: Record<string, unknown>[], config: Record<string, unknown>): Record<string, unknown>[] {
  const { column, operator, value } = config as {
    column: string;
    operator: 'eq' | 'neq' | 'gt' | 'lt' | 'gte' | 'lte' | 'contains';
    value: string;
  };

  return data.filter(row => {
    const cellValue = row[column];
    const compareValue = operator === 'contains' ? value : (isNaN(Number(value)) ? value : Number(value));
    const cellNum = Number(cellValue);

    switch (operator) {
      case 'eq': return String(cellValue) === String(compareValue);
      case 'neq': return String(cellValue) !== String(compareValue);
      case 'gt': return !isNaN(cellNum) && cellNum > Number(compareValue);
      case 'lt': return !isNaN(cellNum) && cellNum < Number(compareValue);
      case 'gte': return !isNaN(cellNum) && cellNum >= Number(compareValue);
      case 'lte': return !isNaN(cellNum) && cellNum <= Number(compareValue);
      case 'contains': return String(cellValue).toLowerCase().includes(String(compareValue).toLowerCase());
      default: return true;
    }
  });
}

function applyGroup(data: Record<string, unknown>[], config: Record<string, unknown>): Record<string, unknown>[] {
  const { groupBy, aggregations } = config as {
    groupBy: string[];
    aggregations: { column: string; func: 'sum' | 'count' | 'avg' | 'min' | 'max' }[];
  };

  const groups: Record<string, Record<string, unknown>[]> = {};

  data.forEach(row => {
    const key = groupBy.map(col => String(row[col] ?? 'null')).join('|');
    if (!groups[key]) groups[key] = [];
    groups[key].push(row);
  });

  const result: Record<string, unknown>[] = [];

  Object.entries(groups).forEach(([key, rows]) => {
    const newRow: Record<string, unknown> = {};
    const keyParts = key.split('|');
    groupBy.forEach((col, i) => {
      newRow[col] = keyParts[i];
    });

    aggregations.forEach(agg => {
      const values = rows.map(r => Number(r[agg.column])).filter(v => !isNaN(v));
      const aggName = `${agg.column}_${agg.func}`;

      switch (agg.func) {
        case 'sum': newRow[aggName] = values.reduce((a, b) => a + b, 0); break;
        case 'count': newRow[aggName] = values.length; break;
        case 'avg': newRow[aggName] = values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0; break;
        case 'min': newRow[aggName] = values.length > 0 ? Math.min(...values) : null; break;
        case 'max': newRow[aggName] = values.length > 0 ? Math.max(...values) : null; break;
      }
    });

    result.push(newRow);
  });

  return result;
}

export function DataTransformations() {
  const { rows: originalRows, columns: originalColumns, columnTypes } = useAnalytics();
  const { currentFile } = useFileStore();
  
  const [transformations, setTransformations] = useState<Transformation[]>([]);
  const [transformedData, setTransformedData] = useState<Record<string, unknown>[]>([]);
  const [selectedTransform, setSelectedTransform] = useState<TransformationType>('pivot');
  const [showConfig, setShowConfig] = useState(false);

  const numericCols = originalColumns.filter(c => columnTypes[c] === 'numeric');
  const textCols = originalColumns.filter(c => columnTypes[c] === 'text');

  const addTransformation = (type: TransformationType) => {
    const newTransform: Transformation = {
      id: generateId(),
      type,
      config: getDefaultConfig(type),
    };
    setTransformations(prev => [...prev, newTransform]);
    setSelectedTransform(type);
    setShowConfig(true);
  };

  const getDefaultConfig = (type: TransformationType): Record<string, unknown> => {
    switch (type) {
      case 'pivot':
        return { rows: textCols[0] || '', columns: textCols[0] || '', values: numericCols[0] || '', aggregation: 'sum' as const };
      case 'unpivot':
        return { columns: numericCols, variableName: 'Variable', valueName: 'Value' };
      case 'merge':
        return { leftKey: originalColumns[0] || '', rightKey: originalColumns[0] || '', joinType: 'inner' as const };
      case 'calculated':
        return { name: 'NewColumn', formula: '', sourceColumns: [] };
      case 'filter':
        return { column: originalColumns[0] || '', operator: 'eq' as const, value: '' };
      case 'group':
        return { groupBy: [textCols[0] || ''], aggregations: [{ column: numericCols[0] || '', func: 'sum' as const }] };
      default:
        return {};
    }
  };

  const updateTransformation = (id: string, config: Record<string, unknown>) => {
    setTransformations(prev => prev.map(t => t.id === id ? { ...t, config } : t));
  };

  const removeTransformation = (id: string) => {
    setTransformations(prev => prev.filter(t => t.id !== id));
  };

  const applyAllTransformations = () => {
    let data = [...originalRows] as Record<string, unknown>[];

    transformations.forEach(transform => {
      switch (transform.type) {
        case 'pivot': data = applyPivot(data, transform.config); break;
        case 'unpivot': data = applyUnpivot(data, transform.config); break;
        case 'calculated': data = applyCalculatedColumn(data, transform.config); break;
        case 'filter': data = applyFilter(data, transform.config); break;
        case 'group': data = applyGroup(data, transform.config); break;
      }
    });

    setTransformedData(data);
  };

  const resetAll = () => {
    setTransformations([]);
    setTransformedData([]);
  };

  const TransformConfig = ({ transform }: { transform: Transformation }) => {
    const config = transform.config;

    if (transform.type === 'pivot') {
      return (
        <div className="space-y-3">
          <div>
            <label className="text-sm font-medium">Row Field</label>
            <select
              value={config.rows as string}
              onChange={(e) => updateTransformation(transform.id, { ...config, rows: e.target.value })}
              className="w-full p-2 border rounded-lg mt-1"
            >
              {textCols.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Column Field</label>
            <select
              value={config.columns as string}
              onChange={(e) => updateTransformation(transform.id, { ...config, columns: e.target.value })}
              className="w-full p-2 border rounded-lg mt-1"
            >
              {textCols.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Value Field</label>
            <select
              value={config.values as string}
              onChange={(e) => updateTransformation(transform.id, { ...config, values: e.target.value })}
              className="w-full p-2 border rounded-lg mt-1"
            >
              {numericCols.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Aggregation</label>
            <select
              value={config.aggregation as string}
              onChange={(e) => updateTransformation(transform.id, { ...config, aggregation: e.target.value })}
              className="w-full p-2 border rounded-lg mt-1"
            >
              <option value="sum">Sum</option>
              <option value="count">Count</option>
              <option value="avg">Average</option>
              <option value="min">Min</option>
              <option value="max">Max</option>
            </select>
          </div>
        </div>
      );
    }

    if (transform.type === 'unpivot') {
      return (
        <div className="space-y-3">
          <div>
            <label className="text-sm font-medium">Columns to Unpivot</label>
            <div className="mt-1 max-h-32 overflow-auto border rounded-lg p-2">
              {numericCols.map(c => (
                <label key={c} className="flex items-center gap-2 py-1">
                  <input
                    type="checkbox"
                    checked={(config.columns as string[]).includes(c)}
                    onChange={(e) => {
                      const cols = e.target.checked
                        ? [...(config.columns as string[]), c]
                        : (config.columns as string[]).filter(x => x !== c);
                      updateTransformation(transform.id, { ...config, columns: cols });
                    }}
                    className="rounded"
                  />
                  <span className="text-sm">{c}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">Variable Column Name</label>
            <input
              type="text"
              value={config.variableName as string}
              onChange={(e) => updateTransformation(transform.id, { ...config, variableName: e.target.value })}
              className="w-full p-2 border rounded-lg mt-1"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Value Column Name</label>
            <input
              type="text"
              value={config.valueName as string}
              onChange={(e) => updateTransformation(transform.id, { ...config, valueName: e.target.value })}
              className="w-full p-2 border rounded-lg mt-1"
            />
          </div>
        </div>
      );
    }

    if (transform.type === 'filter') {
      return (
        <div className="space-y-3">
          <div>
            <label className="text-sm font-medium">Column</label>
            <select
              value={config.column as string}
              onChange={(e) => updateTransformation(transform.id, { ...config, column: e.target.value })}
              className="w-full p-2 border rounded-lg mt-1"
            >
              {originalColumns.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Operator</label>
            <select
              value={config.operator as string}
              onChange={(e) => updateTransformation(transform.id, { ...config, operator: e.target.value })}
              className="w-full p-2 border rounded-lg mt-1"
            >
              <option value="eq">Equals</option>
              <option value="neq">Not Equals</option>
              <option value="gt">Greater Than</option>
              <option value="lt">Less Than</option>
              <option value="gte">Greater or Equal</option>
              <option value="lte">Less or Equal</option>
              <option value="contains">Contains</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Value</label>
            <input
              type="text"
              value={config.value as string}
              onChange={(e) => updateTransformation(transform.id, { ...config, value: e.target.value })}
              className="w-full p-2 border rounded-lg mt-1"
            />
          </div>
        </div>
      );
    }

    if (transform.type === 'group') {
      return (
        <div className="space-y-3">
          <div>
            <label className="text-sm font-medium">Group By</label>
            <div className="mt-1 max-h-24 overflow-auto border rounded-lg p-2">
              {textCols.map(c => (
                <label key={c} className="flex items-center gap-2 py-1">
                  <input
                    type="checkbox"
                    checked={(config.groupBy as string[]).includes(c)}
                    onChange={(e) => {
                      const groupBy = e.target.checked
                        ? [...(config.groupBy as string[]), c]
                        : (config.groupBy as string[]).filter(x => x !== c);
                      updateTransformation(transform.id, { ...config, groupBy });
                    }}
                    className="rounded"
                  />
                  <span className="text-sm">{c}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">Aggregations</label>
            {((config.aggregations as { column: string; func: string }[]) || []).map((agg, i) => (
              <div key={i} className="flex gap-2 mt-2">
                <select
                  value={agg.column}
                  onChange={(e) => {
                    const aggs = [...(config.aggregations as { column: string; func: string }[])];
                    aggs[i] = { ...agg, column: e.target.value };
                    updateTransformation(transform.id, { ...config, aggregations: aggs });
                  }}
                  className="flex-1 p-2 border rounded-lg"
                >
                  {numericCols.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <select
                  value={agg.func}
                  onChange={(e) => {
                    const aggs = [...(config.aggregations as { column: string; func: string }[])];
                    aggs[i] = { ...agg, func: e.target.value };
                    updateTransformation(transform.id, { ...config, aggregations: aggs });
                  }}
                  className="w-24 p-2 border rounded-lg"
                >
                  <option value="sum">Sum</option>
                  <option value="count">Count</option>
                  <option value="avg">Avg</option>
                  <option value="min">Min</option>
                  <option value="max">Max</option>
                </select>
                <button
                  onClick={() => {
                    const aggs = (config.aggregations as { column: string; func: string }[]).filter((_, idx) => idx !== i);
                    updateTransformation(transform.id, { ...config, aggregations: aggs });
                  }}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button
              onClick={() => {
                const aggs = [...(config.aggregations as { column: string; func: string }[]), { column: numericCols[0] || '', func: 'sum' as const }];
                updateTransformation(transform.id, { ...config, aggregations: aggs });
              }}
              className="flex items-center gap-1 text-sm text-primary mt-2"
            >
              <Plus className="w-4 h-4" /> Add Aggregation
            </button>
          </div>
        </div>
      );
    }

    if (transform.type === 'calculated') {
      return (
        <div className="space-y-3">
          <div>
            <label className="text-sm font-medium">Column Name</label>
            <input
              type="text"
              value={config.name as string}
              onChange={(e) => updateTransformation(transform.id, { ...config, name: e.target.value })}
              className="w-full p-2 border rounded-lg mt-1"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Formula</label>
            <textarea
              value={config.formula as string}
              onChange={(e) => updateTransformation(transform.id, { ...config, formula: e.target.value })}
              placeholder="e.g., col1 + col2 * 2"
              className="w-full p-2 border rounded-lg mt-1 font-mono text-sm h-20"
            />
            <p className="text-xs text-muted-foreground mt-1">Use column names directly. Operators: + - * / %</p>
          </div>
        </div>
      );
    }

    return null;
  };

  const transformIcons: Record<TransformationType, React.ReactNode> = {
    pivot: <Table className="w-4 h-4" />,
    unpivot: <ArrowRightLeft className="w-4 h-4" />,
    merge: <GitMerge className="w-4 h-4" />,
    calculated: <Calculator className="w-4 h-4" />,
    filter: <Filter className="w-4 h-4" />,
    group: <Group className="w-4 h-4" />,
  };

  const transformLabels: Record<TransformationType, string> = {
    pivot: 'Pivot Table',
    unpivot: 'Unpivot',
    merge: 'Merge Tables',
    calculated: 'Calculated Column',
    filter: 'Filter Rows',
    group: 'Group & Aggregate',
  };

  const displayData = transformedData.length > 0 ? transformedData : originalRows;
  const displayColumns = displayData.length > 0 ? Object.keys(displayData[0]) : originalColumns;

  return (
    <div className="flex h-full">
      <div className="w-72 border-r bg-card p-4 overflow-auto">
        <h2 className="text-lg font-semibold mb-4">Data Transformations</h2>

        <div className="space-y-2 mb-6">
          {Object.entries(transformLabels).map(([type, label]) => (
            <button
              key={type}
              onClick={() => addTransformation(type as TransformationType)}
              className="w-full flex items-center gap-2 p-3 border rounded-lg hover:border-primary transition-colors"
            >
              {transformIcons[type as TransformationType]}
              <span className="text-sm">{label}</span>
            </button>
          ))}
        </div>

        {transformations.length > 0 && (
          <div className="border-t pt-4">
            <h3 className="text-sm font-medium mb-2">Applied Transformations</h3>
            <div className="space-y-2">
              {transformations.map((t, i) => (
                <div key={t.id} className="p-3 bg-muted/50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">{i + 1}. {transformLabels[t.type]}</span>
                    <button
                      onClick={() => removeTransformation(t.id)}
                      className="text-red-500 hover:bg-red-50 rounded p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedTransform(t.type);
                      setShowConfig(true);
                    }}
                    className="text-xs text-primary"
                  >
                    Edit Config
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-2 mt-6">
          <button
            onClick={applyAllTransformations}
            disabled={transformations.length === 0}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
          >
            <Play className="w-4 h-4" />
            Apply
          </button>
          <button
            onClick={resetAll}
            disabled={transformations.length === 0}
            className="px-4 py-2 border rounded-lg hover:bg-muted disabled:opacity-50"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        {showConfig && transformations.length > 0 && (
          <div className="border-b bg-card p-4">
            <h3 className="font-medium mb-3">
              Configure: {transformLabels[transformations[transformations.length - 1]?.type || 'filter']}
            </h3>
            <TransformConfig transform={transformations[transformations.length - 1]} />
          </div>
        )}

        <div className="flex-1 overflow-auto p-4">
          {displayData.length > 0 ? (
            <div className="bg-card border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted sticky top-0">
                  <tr>
                    {displayColumns.map(col => (
                      <th key={col} className="px-4 py-3 text-left font-medium">{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {displayData.slice(0, 100).map((row, i) => (
                    <tr key={i} className="border-t hover:bg-muted/50">
                      {displayColumns.map(col => (
                        <td key={col} className="px-4 py-2">
                          {row[col] === null || row[col] === undefined ? (
                            <span className="text-muted-foreground italic">null</span>
                          ) : typeof row[col] === 'number' ? (
                            (row[col] as number).toLocaleString(undefined, { maximumFractionDigits: 4 })
                          ) : (
                            String(row[col])
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {displayData.length > 100 && (
                <div className="p-4 text-center text-muted-foreground border-t">
                  Showing 100 of {displayData.length.toLocaleString()} rows
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
              <Columns className="w-16 h-16 mb-4 opacity-30" />
              <p className="text-lg">Select a transformation to begin</p>
              <p className="text-sm mt-1">Transform your data with pivot, filter, group, and more</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
