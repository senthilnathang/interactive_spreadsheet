import { useState, useCallback, memo, useMemo } from 'react';
import { 
  Calculator, 
  Plus, 
  Trash2, 
  X, 
  CheckCircle, 
  AlertCircle,
  Hash,
  Type,
  ChevronDown,
  GripVertical,
  HelpCircle
} from 'lucide-react';

export interface CalculatedField {
  id: string;
  name: string;
  formula: string;
  format: 'number' | 'currency' | 'percent' | 'decimal';
  decimalPlaces: number;
  prefix?: string;
  suffix?: string;
}

interface CalculatedFieldsProps {
  columns: string[];
  data: Record<string, unknown>[];
  onApply?: (fields: CalculatedField[], computedData: Record<string, unknown>[]) => void;
}

type TokenType = 'NUMBER' | 'COLUMN' | 'OPERATOR' | 'FUNCTION' | 'LPAREN' | 'RPAREN' | 'COMMA';

interface Token {
  type: TokenType;
  value: string;
}

const FUNCTIONS: Record<string, { params: number; fn: (...args: number[]) => number }> = {
  SUM: { params: -1, fn: (...args) => args.reduce((a, b) => a + b, 0) },
  AVG: { params: -1, fn: (...args) => args.length ? args.reduce((a, b) => a + b, 0) / args.length : 0 },
  COUNT: { params: -1, fn: (...args) => args.length },
  MIN: { params: -1, fn: (...args) => Math.min(...args) },
  MAX: { params: -1, fn: (...args) => Math.max(...args) },
  ABS: { params: 1, fn: (a) => Math.abs(a) },
  ROUND: { params: 2, fn: (a, b) => Math.round(a * Math.pow(10, b)) / Math.pow(10, b) },
  FLOOR: { params: 1, fn: (a) => Math.floor(a) },
  CEIL: { params: 1, fn: (a) => Math.ceil(a) },
  SQRT: { params: 1, fn: (a) => Math.sqrt(a) },
  POW: { params: 2, fn: (a, b) => Math.pow(a, b) },
  MOD: { params: 2, fn: (a, b) => a % b },
  IF: { params: 3, fn: (cond, then, else_) => cond !== 0 ? then : else_ },
  AND: { params: -1, fn: (...args) => args.every(a => a !== 0) ? 1 : 0 },
  OR: { params: -1, fn: (...args) => args.some(a => a !== 0) ? 1 : 0 },
  NOT: { params: 1, fn: (a) => a === 0 ? 1 : 0 },
};

const OPERATORS = ['+', '-', '*', '/', '%', '>', '<', '>=', '<=', '==', '!='];

function tokenize(formula: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const s = formula.replace(/\s+/g, '').toUpperCase();
  
  while (i < s.length) {
    const c = s[i];
    
    if (/[0-9.]/.test(c)) {
      let num = '';
      while (i < s.length && /[0-9.]/.test(s[i])) {
        num += s[i];
        i++;
      }
      tokens.push({ type: 'NUMBER', value: num });
    } else if (/[A-Z]/.test(c)) {
      let id = '';
      while (i < s.length && /[A-Z0-9_]/.test(s[i])) {
        id += s[i];
        i++;
      }
      if (FUNCTIONS[id]) {
        tokens.push({ type: 'FUNCTION', value: id });
      } else {
        tokens.push({ type: 'COLUMN', value: id });
      }
    } else if (c === '(') {
      tokens.push({ type: 'LPAREN', value: '(' });
      i++;
    } else if (c === ')') {
      tokens.push({ type: 'RPAREN', value: ')' });
      i++;
    } else if (c === ',') {
      tokens.push({ type: 'COMMA', value: ',' });
      i++;
    } else if (OPERATORS.includes(s.slice(i, i + 2))) {
      tokens.push({ type: 'OPERATOR', value: s.slice(i, i + 2) });
      i += 2;
    } else if (OPERATORS.includes(c)) {
      tokens.push({ type: 'OPERATOR', value: c });
      i++;
    }
  }
  
  return tokens;
}

function evaluate(tokens: Token[], context: Record<string, number>): number {
  const values: (number | number[])[] = [];
  const ops: string[] = [];
  
  const applyOp = () => {
    const op = ops.pop()!;
    const b = values.pop() as number;
    const a = values.pop() as number;
    
    switch (op) {
      case '+': values.push(a + b); break;
      case '-': values.push(a - b); break;
      case '*': values.push(a * b); break;
      case '/': values.push(b !== 0 ? a / b : 0); break;
      case '%': values.push(a % b); break;
      case '>': values.push(a > b ? 1 : 0); break;
      case '<': values.push(a < b ? 1 : 0); break;
      case '>=': values.push(a >= b ? 1 : 0); break;
      case '<=': values.push(a <= b ? 1 : 0); break;
      case '==': values.push(a === b ? 1 : 0); break;
      case '!=': values.push(a !== b ? 1 : 0); break;
    }
  };
  
  const precedence: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2, '%': 2, '>': 0, '<': 0, '>=': 0, '<=': 0, '==': 0, '!=': 0 };
  
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    
    if (token.type === 'NUMBER') {
      values.push(parseFloat(token.value));
    } else if (token.type === 'COLUMN') {
      values.push(context[token.value] ?? 0);
    } else if (token.type === 'FUNCTION') {
      ops.push(token.value);
    } else if (token.type === 'LPAREN') {
      ops.push('(');
    } else if (token.type === 'RPAREN') {
      while (ops.length && ops[ops.length - 1] !== '(' && ops[ops.length - 1] !== 'FUNCTION') {
        applyOp();
      }
      const top = ops.pop();
      if (top === 'FUNCTION') {
        const fnName = ops.pop()!;
        const fn = FUNCTIONS[fnName];
        if (fn) {
          let params: number[] = [];
          while (values.length && typeof values[values.length - 1] === 'number') {
            params.unshift(values.pop() as number);
          }
          values.push(fn.fn(...params));
        }
      }
    } else if (token.type === 'COMMA') {
      while (ops.length && ops[ops.length - 1] !== '(' && ops[ops.length - 1] !== 'FUNCTION') {
        applyOp();
      }
    } else if (token.type === 'OPERATOR') {
      while (ops.length && ops[ops.length - 1] !== '(' && ops[ops.length - 1] !== 'FUNCTION' &&
             precedence[ops[ops.length - 1]] >= precedence[token.value]) {
        applyOp();
      }
      ops.push(token.value);
    }
  }
  
  while (ops.length) applyOp();
  return values.pop() as number || 0;
}

function validateFormula(formula: string, columns: string[]): { valid: boolean; error?: string } {
  try {
    const tokens = tokenize(formula);
    const colSet = new Set(columns.map(c => c.toUpperCase()));
    
    for (const token of tokens) {
      if (token.type === 'COLUMN' && !colSet.has(token.value)) {
        return { valid: false, error: `Unknown column: ${token.value}` };
      }
      if (token.type === 'FUNCTION' && !FUNCTIONS[token.value]) {
        return { valid: false, error: `Unknown function: ${token.value}` };
      }
    }
    
    const testContext: Record<string, number> = {};
    columns.forEach(c => { testContext[c.toUpperCase()] = 1; });
    
    evaluate(tokens, testContext);
    return { valid: true };
  } catch (e) {
    return { valid: false, error: 'Invalid formula syntax' };
  }
}

function formatValue(value: number, field: CalculatedField): string {
  const decimals = field.decimalPlaces;
  let formatted: string;
  
  switch (field.format) {
    case 'currency':
      formatted = value.toFixed(decimals);
      break;
    case 'percent':
      formatted = (value * 100).toFixed(decimals) + '%';
      break;
    case 'decimal':
      formatted = value.toFixed(decimals);
      break;
    default:
      formatted = value.toLocaleString(undefined, { maximumFractionDigits: decimals });
  }
  
  return `${field.prefix || ''}${formatted}${field.suffix || ''}`;
}

function FormulaHelp() {
  return (
    <div className="text-xs text-muted-foreground bg-muted p-3 rounded-lg space-y-2">
      <div className="font-medium text-foreground">Formula Syntax</div>
      <div className="space-y-1">
        <div><code className="bg-background px-1 rounded">[COLUMN]</code> - Reference a column</div>
        <div><code className="bg-background px-1 rounded">[COLUMN] + 10</code> - Operations</div>
        <div><code className="bg-background px-1 rounded">SUM([A], [B])</code> - Sum of columns</div>
      </div>
      <div className="font-medium text-foreground mt-2">Available Functions</div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px]">
        <div>SUM(a, b, ...)</div>
        <div>AVG(a, b, ...)</div>
        <div>MIN(a, b, ...)</div>
        <div>MAX(a, b, ...)</div>
        <div>ABS(x)</div>
        <div>ROUND(x, n)</div>
        <div>SQRT(x)</div>
        <div>IF(cond, t, f)</div>
      </div>
      <div className="font-medium text-foreground mt-2">Examples</div>
      <div className="space-y-1 text-[10px]">
        <div><code className="bg-background px-1 rounded">[PRICE] * [QUANTITY]</code></div>
        <div><code className="bg-background px-1 rounded">[REVENUE] / [EXPENSES]</code></div>
        <div><code className="bg-background px-1 rounded">AVG([A], [B], [C])</code></div>
      </div>
    </div>
  );
}

export const CalculatedFields = memo(function CalculatedFields({
  columns,
  data,
  onApply,
}: CalculatedFieldsProps) {
  const [fields, setFields] = useState<CalculatedField[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [newField, setNewField] = useState<Partial<CalculatedField>>({
    name: '',
    formula: '',
    format: 'number',
    decimalPlaces: 2,
  });
  const [validation, setValidation] = useState<{ valid: boolean; error?: string }>({ valid: true });

  const computedData = useMemo(() => {
    if (fields.length === 0 || data.length === 0) return data;

    return data.map(row => {
      const newRow = { ...row };
      const context: Record<string, number> = {};
      
      columns.forEach(col => {
        const val = row[col];
        context[col.toUpperCase()] = typeof val === 'number' ? val : parseFloat(String(val)) || 0;
      });
      
      for (const field of fields) {
        try {
          const tokens = tokenize(field.formula);
          const result = evaluate(tokens, context);
          (newRow as Record<string, unknown>)[field.name] = result;
          context[field.name.toUpperCase()] = result;
        } catch {
          (newRow as Record<string, unknown>)[field.name] = 0;
        }
      }
      
      return newRow;
    });
  }, [data, fields, columns]);

  const handleFormulaChange = useCallback((formula: string) => {
    setNewField(prev => ({ ...prev, formula }));
    setValidation(validateFormula(formula, columns));
  }, [columns]);

  const addField = useCallback(() => {
    if (!newField.name || !newField.formula || !validation.valid) return;
    
    const field: CalculatedField = {
      id: `field-${Date.now()}`,
      name: newField.name!,
      formula: newField.formula!.toUpperCase(),
      format: newField.format || 'number',
      decimalPlaces: newField.decimalPlaces ?? 2,
      prefix: newField.prefix,
      suffix: newField.suffix,
    };
    
    setFields(prev => [...prev, field]);
    setShowAdd(false);
    setNewField({ name: '', formula: '', format: 'number', decimalPlaces: 2 });
    setValidation({ valid: true });
  }, [newField, validation]);

  const removeField = useCallback((id: string) => {
    setFields(prev => prev.filter(f => f.id !== id));
  }, []);

  const handleApply = useCallback(() => {
    onApply?.(fields, computedData);
  }, [fields, computedData, onApply]);

  const sampleResult = useMemo(() => {
    if (!newField.formula || !validation.valid || data.length === 0) return null;
    
    try {
      const row = data[0];
      const context: Record<string, number> = {};
      columns.forEach(col => {
        const val = row[col];
        context[col.toUpperCase()] = typeof val === 'number' ? val : parseFloat(String(val)) || 0;
      });
      
      const tokens = tokenize(newField.formula.toUpperCase());
      return evaluate(tokens, context);
    } catch {
      return null;
    }
  }, [newField.formula, validation, data, columns]);

  return (
    <div className="bg-card border rounded-lg p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-primary" />
          <h3 className="font-semibold">Calculated Fields</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowHelp(!showHelp)}
            className={`p-2 rounded-lg transition-colors ${showHelp ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'}`}
            title="Formula Help"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-1 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-sm hover:bg-primary/90"
          >
            <Plus className="w-4 h-4" />
            Add Field
          </button>
        </div>
      </div>

      {showHelp && <FormulaHelp />}

      {fields.length === 0 && !showAdd && (
        <div className="text-center py-8 text-muted-foreground">
          <Calculator className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>No calculated fields</p>
          <p className="text-sm">Create custom formulas to add derived columns</p>
        </div>
      )}

      {fields.length > 0 && (
        <div className="space-y-2">
          {fields.map((field) => (
            <div key={field.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
              <div className="flex-1">
                <div className="font-medium text-sm">{field.name}</div>
                <div className="text-xs text-muted-foreground font-mono">{field.formula}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-mono bg-background px-2 py-1 rounded">
                  {formatValue(sampleResult || 0, field)}
                </span>
                <button
                  onClick={() => removeField(field.id)}
                  className="p-1 hover:bg-destructive/10 rounded text-destructive"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAdd && (
        <div className="border rounded-lg p-4 space-y-4 bg-muted/50">
          <div className="flex items-center justify-between">
            <h4 className="font-medium">New Calculated Field</h4>
            <button onClick={() => setShowAdd(false)} className="p-1 hover:bg-muted rounded">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium block mb-1">Field Name</label>
              <input
                type="text"
                value={newField.name}
                onChange={(e) => setNewField(prev => ({ ...prev, name: e.target.value }))}
                className="w-full px-3 py-2 border rounded-lg bg-background"
                placeholder="e.g., Total Revenue"
              />
            </div>

            <div>
              <label className="text-sm font-medium block mb-1">Format</label>
              <select
                value={newField.format}
                onChange={(e) => setNewField(prev => ({ ...prev, format: e.target.value as CalculatedField['format'] }))}
                className="w-full px-3 py-2 border rounded-lg bg-background"
              >
                <option value="number">Number</option>
                <option value="currency">Currency</option>
                <option value="percent">Percent</option>
                <option value="decimal">Decimal</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium block mb-1">Formula</label>
            <input
              type="text"
              value={newField.formula}
              onChange={(e) => handleFormulaChange(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg bg-background font-mono ${
                !validation.valid ? 'border-destructive' : ''
              }`}
              placeholder="e.g., [PRICE] * [QUANTITY]"
            />
            {!validation.valid && (
              <p className="text-xs text-destructive mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                {validation.error}
              </p>
            )}
            {validation.valid && newField.formula && (
              <p className="text-xs text-muted-foreground mt-1">
                Preview: {sampleResult !== null ? formatValue(sampleResult, newField as CalculatedField) : '—'}
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium block mb-1">Decimal Places</label>
              <input
                type="number"
                min="0"
                max="10"
                value={newField.decimalPlaces}
                onChange={(e) => setNewField(prev => ({ ...prev, decimalPlaces: parseInt(e.target.value) || 0 }))}
                className="w-full px-3 py-2 border rounded-lg bg-background"
              />
            </div>

            <div>
              <label className="text-sm font-medium block mb-1">Prefix (optional)</label>
              <input
                type="text"
                value={newField.prefix || ''}
                onChange={(e) => setNewField(prev => ({ ...prev, prefix: e.target.value }))}
                className="w-full px-3 py-2 border rounded-lg bg-background"
                placeholder="$"
              />
            </div>

            <div>
              <label className="text-sm font-medium block mb-1">Suffix (optional)</label>
              <input
                type="text"
                value={newField.suffix || ''}
                onChange={(e) => setNewField(prev => ({ ...prev, suffix: e.target.value }))}
                className="w-full px-3 py-2 border rounded-lg bg-background"
                placeholder="%"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium block mb-2">Available Columns</label>
            <div className="flex flex-wrap gap-1">
              {columns.map(col => (
                <button
                  key={col}
                  onClick={() => handleFormulaChange((newField.formula || '') + `[${col.toUpperCase()}]`)}
                  className="px-2 py-1 bg-background border rounded text-xs hover:bg-muted font-mono"
                >
                  {col}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setShowAdd(false)}
              className="px-4 py-2 text-sm border rounded-lg hover:bg-muted"
            >
              Cancel
            </button>
            <button
              onClick={addField}
              disabled={!newField.name || !newField.formula || !validation.valid}
              className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
            >
              Add Field
            </button>
          </div>
        </div>
      )}

      {fields.length > 0 && (
        <button
          onClick={handleApply}
          className="w-full px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 flex items-center justify-center gap-2"
        >
          <CheckCircle className="w-4 h-4" />
          Apply Fields
        </button>
      )}
    </div>
  );
});
