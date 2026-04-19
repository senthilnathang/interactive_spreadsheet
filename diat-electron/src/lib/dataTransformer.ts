import type { ColumnSchema } from '@/context/DataModelContext';

export type TransformationType =
  | 'filter'
  | 'sort'
  | 'aggregate'
  | 'groupBy'
  | 'pivot'
  | 'join'
  | 'union'
  | 'select'
  | 'rename'
  | 'cast'
  | 'derive'
  | 'pivot_wider'
  | 'pivot_longer';

export interface Transformation {
  id: string;
  type: TransformationType;
  config: Record<string, unknown>;
}

export interface FilterConfig {
  column: string;
  operator: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'contains' | 'startsWith' | 'endsWith' | 'isNull' | 'isNotNull' | 'in' | 'notIn';
  value?: unknown;
  values?: unknown[];
}

export interface SortConfig {
  column: string;
  direction: 'asc' | 'desc';
}

export interface AggregateConfig {
  column: string;
  aggregation: 'sum' | 'avg' | 'min' | 'max' | 'count' | 'count_distinct' | 'median' | 'stddev';
  alias?: string;
}

export interface GroupByConfig {
  groupBy: string[];
  aggregations: AggregateConfig[];
}

export interface DeriveConfig {
  name: string;
  expression: string;
}

export interface CastConfig {
  column: string;
  targetType: 'string' | 'number' | 'boolean' | 'date' | 'datetime';
}

export interface RenameConfig {
  column: string;
  newName: string;
}

export interface SelectConfig {
  columns: string[];
  exclude?: string[];
}

export interface PivotConfig {
  index: string[];
  columns: string;
  values: string;
  aggFunc?: 'sum' | 'avg' | 'count' | 'min' | 'max';
  fillValue?: unknown;
}

export interface JoinConfig {
  rightTable: Record<string, unknown>[];
  leftKey: string;
  rightKey: string;
  joinType: 'inner' | 'left' | 'right' | 'full';
  renameConflicting?: Record<string, string>;
}

export class DataTransformer {
  private data: Record<string, unknown>[];
  private columns: ColumnSchema[];

  constructor(data: Record<string, unknown>[], columns: ColumnSchema[]) {
    this.data = data;
    this.columns = columns;
  }

  transform(transformations: Transformation[]): { data: Record<string, unknown>[]; columns: ColumnSchema[] } {
    let currentData = [...this.data];
    let currentColumns = [...this.columns];

    for (const transformation of transformations) {
      const result = this.applyTransformation(currentData, currentColumns, transformation);
      currentData = result.data;
      currentColumns = result.columns;
    }

    return { data: currentData, columns: currentColumns };
  }

  private applyTransformation(
    data: Record<string, unknown>[],
    columns: ColumnSchema[],
    transformation: Transformation
  ): { data: Record<string, unknown>[]; columns: ColumnSchema[] } {
    switch (transformation.type) {
      case 'filter':
        return { data: this.applyFilter(data, columns, transformation.config as unknown as FilterConfig), columns };
      case 'sort':
        return { data: this.applySort(data, columns, transformation.config as unknown as SortConfig), columns };
      case 'aggregate':
        return this.applyAggregate(data, columns, transformation.config as unknown as AggregateConfig);
      case 'groupBy':
        return this.applyGroupBy(data, columns, transformation.config as unknown as GroupByConfig);
      case 'derive':
        return this.applyDerive(data, columns, transformation.config as unknown as DeriveConfig);
      case 'cast':
        return this.applyCast(data, columns, transformation.config as unknown as CastConfig);
      case 'rename':
        return this.applyRename(data, columns, transformation.config as unknown as RenameConfig);
      case 'select':
        return this.applySelect(data, columns, transformation.config as unknown as SelectConfig);
      case 'pivot':
        return this.applyPivot(data, columns, transformation.config as unknown as PivotConfig);
      case 'join':
        return this.applyJoin(data, columns, transformation.config as unknown as JoinConfig);
      default:
        return { data, columns };
    }
  }

  private applyFilter(data: Record<string, unknown>[], columns: ColumnSchema[], config: FilterConfig): Record<string, unknown>[] {
    return data.filter(row => {
      const value = row[config.column];
      
      switch (config.operator) {
        case 'eq':
          return value === config.value;
        case 'neq':
          return value !== config.value;
        case 'gt':
          return typeof value === 'number' && typeof config.value === 'number' && value > config.value;
        case 'gte':
          return typeof value === 'number' && typeof config.value === 'number' && value >= config.value;
        case 'lt':
          return typeof value === 'number' && typeof config.value === 'number' && value < config.value;
        case 'lte':
          return typeof value === 'number' && typeof config.value === 'number' && value <= config.value;
        case 'contains':
          return typeof value === 'string' && typeof config.value === 'string' && value.includes(config.value);
        case 'startsWith':
          return typeof value === 'string' && typeof config.value === 'string' && value.startsWith(config.value);
        case 'endsWith':
          return typeof value === 'string' && typeof config.value === 'string' && value.endsWith(config.value);
        case 'isNull':
          return value === null || value === undefined;
        case 'isNotNull':
          return value !== null && value !== undefined;
        case 'in':
          return config.values?.includes(value);
        case 'notIn':
          return !config.values?.includes(value);
        default:
          return true;
      }
    });
  }

  private applySort(data: Record<string, unknown>[], columns: ColumnSchema[], config: SortConfig): Record<string, unknown>[] {
    return [...data].sort((a, b) => {
      const aVal = a[config.column];
      const bVal = b[config.column];
      
      if (aVal === null || aVal === undefined) return 1;
      if (bVal === null || bVal === undefined) return -1;
      
      let comparison = 0;
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        comparison = aVal - bVal;
      } else {
        comparison = String(aVal).localeCompare(String(bVal));
      }
      
      return config.direction === 'desc' ? -comparison : comparison;
    });
  }

  private applyAggregate(data: Record<string, unknown>[], columns: ColumnSchema[], config: AggregateConfig): { data: Record<string, unknown>[]; columns: ColumnSchema[] } {
    const values = data.map(row => row[config.column]).filter(v => v != null) as number[];
    const alias = config.alias || `${config.aggregation}_${config.column}`;
    
    let result: number;
    
    switch (config.aggregation) {
      case 'sum':
        result = values.reduce((acc, v) => acc + v, 0);
        break;
      case 'avg':
        result = values.length > 0 ? values.reduce((acc, v) => acc + v, 0) / values.length : 0;
        break;
      case 'min':
        result = Math.min(...values);
        break;
      case 'max':
        result = Math.max(...values);
        break;
      case 'count':
        result = data.length;
        break;
      case 'count_distinct':
        result = new Set(values).size;
        break;
      case 'median':
        const sorted = [...values].sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        result = sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
        break;
      case 'stddev':
        const mean = values.reduce((acc, v) => acc + v, 0) / values.length;
        const squareDiffs = values.map(v => Math.pow(v - mean, 2));
        result = Math.sqrt(squareDiffs.reduce((acc, v) => acc + v, 0) / values.length);
        break;
      default:
        result = 0;
    }
    
    return {
      data: [{ [alias]: result }],
      columns: [{ name: alias, type: 'number', nullable: false }],
    };
  }

  private applyGroupBy(data: Record<string, unknown>[], columns: ColumnSchema[], config: GroupByConfig): { data: Record<string, unknown>[]; columns: ColumnSchema[] } {
    const groups = new Map<string, Record<string, unknown>[]>();
    
    data.forEach(row => {
      const key = config.groupBy.map(col => String(row[col])).join('|');
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)!.push(row);
    });
    
    const result: Record<string, unknown>[] = [];
    const newColumns: ColumnSchema[] = [
      ...config.groupBy.map(col => columns.find(c => c.name === col) || { name: col, type: 'string' as const, nullable: false }),
    ];
    
    config.aggregations.forEach(agg => {
      newColumns.push({
        name: agg.alias || `${agg.aggregation}_${agg.column}`,
        type: agg.aggregation === 'count' || agg.aggregation === 'count_distinct' ? 'number' : 'number',
        nullable: false,
      });
    });
    
    groups.forEach((rows, key) => {
      const keyValues = key.split('|');
      const row: Record<string, unknown> = {};
      
      config.groupBy.forEach((col, i) => {
        row[col] = keyValues[i];
      });
      
      config.aggregations.forEach(agg => {
        const values = rows.map(r => r[agg.column]).filter(v => v != null) as number[];
        const alias = agg.alias || `${agg.aggregation}_${agg.column}`;
        
        switch (agg.aggregation) {
          case 'sum':
            row[alias] = values.reduce((acc, v) => acc + v, 0);
            break;
          case 'avg':
            row[alias] = values.length > 0 ? values.reduce((acc, v) => acc + v, 0) / values.length : 0;
            break;
          case 'min':
            row[alias] = values.length > 0 ? Math.min(...values) : null;
            break;
          case 'max':
            row[alias] = values.length > 0 ? Math.max(...values) : null;
            break;
          case 'count':
            row[alias] = rows.length;
            break;
          case 'count_distinct':
            row[alias] = new Set(values).size;
            break;
          default:
            row[alias] = 0;
        }
      });
      
      result.push(row);
    });
    
    return { data: result, columns: newColumns };
  }

  private applyDerive(data: Record<string, unknown>[], columns: ColumnSchema[], config: DeriveConfig): { data: Record<string, unknown>[]; columns: ColumnSchema[] } {
    const newData = data.map(row => {
      const exprResult = this.evaluateExpression(config.expression, row);
      return { ...row, [config.name]: exprResult };
    });
    
    const newColumns: ColumnSchema[] = [
      ...columns,
      { name: config.name, type: 'unknown', nullable: true },
    ];
    
    return { data: newData, columns: newColumns };
  }

  private applyCast(data: Record<string, unknown>[], columns: ColumnSchema[], config: CastConfig): { data: Record<string, unknown>[]; columns: ColumnSchema[] } {
    const newData = data.map(row => {
      let value = row[config.column];
      
      switch (config.targetType) {
        case 'string':
          value = String(value);
          break;
        case 'number':
          value = value !== null && value !== undefined ? Number(value) : null;
          break;
        case 'boolean':
          if (typeof value === 'string') {
            value = value.toLowerCase() === 'true' || value === '1';
          } else {
            value = Boolean(value);
          }
          break;
        case 'date':
        case 'datetime':
          value = value ? new Date(value as string | number).toISOString() : null;
          break;
      }
      
      return { ...row, [config.column]: value };
    });
    
    const newColumns = columns.map(col =>
      col.name === config.column ? { ...col, type: config.targetType } : col
    );
    
    return { data: newData, columns: newColumns };
  }

  private applyRename(data: Record<string, unknown>[], columns: ColumnSchema[], config: RenameConfig): { data: Record<string, unknown>[]; columns: ColumnSchema[] } {
    const newData = data.map(row => {
      const newRow: Record<string, unknown> = {};
      Object.keys(row).forEach(key => {
        if (key === config.column) {
          newRow[config.newName] = row[key];
        } else {
          newRow[key] = row[key];
        }
      });
      return newRow;
    });
    
    const newColumns = columns.map(col =>
      col.name === config.column ? { ...col, name: config.newName } : col
    );
    
    return { data: newData, columns: newColumns };
  }

  private applySelect(data: Record<string, unknown>[], columns: ColumnSchema[], config: SelectConfig): { data: Record<string, unknown>[]; columns: ColumnSchema[] } {
    const columnsToInclude = config.exclude
      ? columns.filter(c => !config.exclude!.includes(c.name))
      : columns.filter(c => config.columns.includes(c.name));
    
    const newData = data.map(row => {
      const newRow: Record<string, unknown> = {};
      columnsToInclude.forEach(col => {
        newRow[col.name] = row[col.name];
      });
      return newRow;
    });
    
    return { data: newData, columns: columnsToInclude };
  }

  private applyPivot(data: Record<string, unknown>[], columns: ColumnSchema[], config: PivotConfig): { data: Record<string, unknown>[]; columns: ColumnSchema[] } {
    const pivotValues = new Map<string, Map<string, number>>();
    const indexValues = new Map<string, Set<string>>();
    
    data.forEach(row => {
      const indexKey = config.index.map(col => String(row[col])).join('|');
      const pivotKey = String(row[config.columns]);
      const value = Number(row[config.values]) || 0;
      
      if (!pivotValues.has(indexKey)) {
        pivotValues.set(indexKey, new Map());
      }
      
      const current = pivotValues.get(indexKey)!.get(pivotKey) || 0;
      pivotValues.get(indexKey)!.set(pivotKey, current + value);
      
      if (!indexValues.has(indexKey)) {
        indexValues.set(indexKey, new Set());
      }
      indexValues.get(indexKey)!.add(pivotKey);
    });
    
    const allPivotValues = new Set<string>();
    pivotValues.forEach(pv => pv.forEach((_, key) => allPivotValues.add(key)));
    
    const result: Record<string, unknown>[] = [];
    const newColumns: ColumnSchema[] = [
      ...config.index.map(col => columns.find(c => c.name === col) || { name: col, type: 'string' as const, nullable: false }),
      ...Array.from(allPivotValues).sort().map(name => ({ name, type: 'number' as const, nullable: true })),
    ];
    
    pivotValues.forEach((pivotMap, indexKey) => {
      const row: Record<string, unknown> = {};
      const indexParts = indexKey.split('|');
      config.index.forEach((col, i) => {
        row[col] = indexParts[i];
      });
      
      allPivotValues.forEach(pv => {
        row[pv] = config.fillValue !== undefined ? config.fillValue : pivotMap.get(pv) || 0;
      });
      
      result.push(row);
    });
    
    return { data: result, columns: newColumns };
  }

  private applyJoin(data: Record<string, unknown>[], columns: ColumnSchema[], config: JoinConfig): { data: Record<string, unknown>[]; columns: ColumnSchema[] } {
    const rightMap = new Map<unknown, Record<string, unknown>[]>();
    
    config.rightTable.forEach(rightRow => {
      const key = rightRow[config.rightKey];
      if (!rightMap.has(key)) {
        rightMap.set(key, []);
      }
      rightMap.get(key)!.push(rightRow);
    });
    
    const result: Record<string, unknown>[] = [];
    
    data.forEach(leftRow => {
      const key = leftRow[config.leftKey];
      const rightRows = rightMap.get(key) || [];
      
      if (rightRows.length === 0 && config.joinType !== 'left') {
        return;
      }
      
      if (rightRows.length === 0 && config.joinType === 'left') {
        result.push({ ...leftRow });
        return;
      }
      
      rightRows.forEach(rightRow => {
        const merged: Record<string, unknown> = { ...leftRow };
        
        Object.keys(rightRow).forEach(rightKey => {
          if (rightKey !== config.rightKey) {
            if (merged.hasOwnProperty(rightKey) && config.renameConflicting) {
              merged[config.renameConflicting[rightKey] || `${rightKey}_right`] = rightRow[rightKey];
            } else if (merged.hasOwnProperty(rightKey)) {
              merged[`${rightKey}_right`] = rightRow[rightKey];
            } else {
              merged[rightKey] = rightRow[rightKey];
            }
          }
        });
        
        result.push(merged);
      });
    });
    
    return { data: result, columns };
  }

  private evaluateExpression(expression: string, row: Record<string, unknown>): unknown {
    try {
      const safeRow = { ...row };
      
      const funcBody = expression
        .replace(/(\w+)\s*\+\s*(\w+)/g, (_, a, b) => `(${this.safeGet(safeRow, a)} + ${this.safeGet(safeRow, b)})`)
        .replace(/(\w+)\s*-\s*(\w+)/g, (_, a, b) => `(${this.safeGet(safeRow, a)} - ${this.safeGet(safeRow, b)})`)
        .replace(/(\w+)\s*\*\s*(\w+)/g, (_, a, b) => `(${this.safeGet(safeRow, a)} * ${this.safeGet(safeRow, b)})`)
        .replace(/(\w+)\s*\/\s*(\w+)/g, (_, a, b) => `(${this.safeGet(safeRow, a)} / ${this.safeGet(safeRow, b)})`);
      
      if (/^[\d\s+\-*/().]+$/.test(funcBody)) {
        return Function(`"use strict"; return (${funcBody})`)();
      }
      
      return expression;
    } catch {
      return null;
    }
  }

  private safeGet(obj: Record<string, unknown>, key: string): unknown {
    return obj.hasOwnProperty(key) ? obj[key] : 0;
  }
}

export function createTransformation(type: TransformationType, config: Record<string, unknown>): Transformation {
  return {
    id: Math.random().toString(36).substring(2, 9),
    type,
    config,
  };
}
