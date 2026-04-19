import React, { useState, useCallback, useMemo } from 'react';
import {
  Calculator,
  Check,
  X,
  ChevronRight,
  Hash,
  Plus,
  Minus,
  Asterisk,
  Slash,
  Percent,
  Equal,
  Info,
} from 'lucide-react';
import { useAnalytics } from '@/hooks/useAnalytics';

interface ParsedFormula {
  type: 'number' | 'operator' | 'function' | 'reference' | 'string';
  value: string;
  children?: ParsedFormula[];
}

const FUNCTIONS: Record<string, { args: number | 'n'; description: string; fn: (...args: number[]) => number }> = {
  SUM: { args: 'n', description: 'Sum of numbers', fn: (...args) => args.reduce((a, b) => a + b, 0) },
  AVG: { args: 'n', description: 'Average of numbers', fn: (...args) => args.reduce((a, b) => a + b, 0) / args.length },
  COUNT: { args: 'n', description: 'Count of numbers', fn: (...args) => args.length },
  MIN: { args: 'n', description: 'Minimum value', fn: (...args) => Math.min(...args) },
  MAX: { args: 'n', description: 'Maximum value', fn: (...args) => Math.max(...args) },
  ABS: { args: 1, description: 'Absolute value', fn: (a) => Math.abs(a) },
  ROUND: { args: 2, description: 'Round to decimals', fn: (a, b) => Number(a.toFixed(b)) },
  FLOOR: { args: 1, description: 'Round down', fn: (a) => Math.floor(a) },
  CEIL: { args: 1, description: 'Round up', fn: (a) => Math.ceil(a) },
  SQRT: { args: 1, description: 'Square root', fn: (a) => Math.sqrt(a) },
  POW: { args: 2, description: 'Power', fn: (a, b) => Math.pow(a, b) },
  MOD: { args: 2, description: 'Modulo', fn: (a, b) => a % b },
  IF: { args: 3, description: 'Conditional', fn: (cond, then, else_) => cond !== 0 ? then : else_ },
  AND: { args: 'n', description: 'Logical AND', fn: (...args) => args.every(a => a !== 0) ? 1 : 0 },
  OR: { args: 'n', description: 'Logical OR', fn: (...args) => args.some(a => a !== 0) ? 1 : 0 },
  NOT: { args: 1, description: 'Logical NOT', fn: (a) => a !== 0 ? 0 : 1 },
  LOG: { args: 1, description: 'Natural logarithm', fn: (a) => Math.log(a) },
  EXP: { args: 1, description: 'Exponential', fn: (a) => Math.exp(a) },
  PI: { args: 0, description: 'Pi constant', fn: () => Math.PI },
  E: { args: 0, description: 'Euler constant', fn: () => Math.E },
};

const OPERATORS: Record<string, { precedence: number; fn: (a: number, b: number) => number }> = {
  '+': { precedence: 1, fn: (a, b) => a + b },
  '-': { precedence: 1, fn: (a, b) => a - b },
  '*': { precedence: 2, fn: (a, b) => a * b },
  '/': { precedence: 2, fn: (a, b) => b !== 0 ? a / b : NaN },
  '%': { precedence: 2, fn: (a, b) => a % b },
  '^': { precedence: 3, fn: (a, b) => Math.pow(a, b) },
};

const COMPARISON_OPS: Record<string, (a: number, b: number) => number> = {
  '>': (a, b) => a > b ? 1 : 0,
  '<': (a, b) => a < b ? 1 : 0,
  '>=': (a, b) => a >= b ? 1 : 0,
  '<=': (a, b) => a <= b ? 1 : 0,
  '==': (a, b) => a === b ? 1 : 0,
  '!=': (a, b) => a !== b ? 1 : 0,
};

class FormulaTokenizer {
  private pos = 0;
  private input: string;

  constructor(input: string) {
    this.input = input.replace(/\s+/g, '');
  }

  tokens(): string[] {
    const tokens: string[] = [];
    
    while (this.pos < this.input.length) {
      const char = this.input[this.pos];

      if (/[0-9.]/.test(char)) {
        tokens.push(this.readNumber());
      } else if (/[a-zA-Z_]/.test(char)) {
        tokens.push(this.readIdentifier());
      } else if (char === '"' || char === "'") {
        tokens.push(this.readString(char));
      } else if (char === '(' || char === ')' || char === ',') {
        tokens.push(char);
        this.pos++;
      } else if (char === '>' || char === '<' || char === '=' || char === '!') {
        tokens.push(this.readComparison());
      } else if ('+-*/%^'.includes(char)) {
        tokens.push(char);
        this.pos++;
      } else {
        this.pos++;
      }
    }

    return tokens;
  }

  private readNumber(): string {
    let num = '';
    while (this.pos < this.input.length && /[0-9.]/.test(this.input[this.pos])) {
      num += this.input[this.pos++];
    }
    return num;
  }

  private readIdentifier(): string {
    let id = '';
    while (this.pos < this.input.length && /[a-zA-Z0-9_]/.test(this.input[this.pos])) {
      id += this.input[this.pos++];
    }
    return id.toUpperCase();
  }

  private readString(quote: string): string {
    this.pos++;
    let str = '';
    while (this.pos < this.input.length && this.input[this.pos] !== quote) {
      str += this.input[this.pos++];
    }
    this.pos++;
    return `"${str}"`;
  }

  private readComparison(): string {
    const start = this.pos;
    const char = this.input[this.pos++];
    
    if (this.input[this.pos] === '=') {
      this.pos++;
      return char + '=';
    }
    
    if (char === '!' && this.input[this.pos] === '=') {
      this.pos++;
      return '!=';
    }
    
    return char;
  }
}

class FormulaParser {
  private tokens: string[];
  private pos = 0;

  constructor(tokens: string[]) {
    this.tokens = tokens;
  }

  parse(): ParsedFormula | null {
    if (this.tokens.length === 0) return null;
    return this.parseExpression();
  }

  private parseExpression(): ParsedFormula | null {
    return this.parseComparison();
  }

  private parseComparison(): ParsedFormula | null {
    let left = this.parseAddSub();

    while (this.pos < this.tokens.length && '<>=!'.includes(this.tokens[this.pos]?.[0] || '')) {
      const op = this.tokens[this.pos++];
      const right = this.parseAddSub();
      left = { type: 'operator', value: op, children: [left!, right!] };
    }

    return left;
  }

  private parseAddSub(): ParsedFormula | null {
    let left = this.parseMulDiv();

    while (this.pos < this.tokens.length && '+-'.includes(this.tokens[this.pos]?.[0] || '')) {
      const op = this.tokens[this.pos++];
      const right = this.parseMulDiv();
      left = { type: 'operator', value: op, children: [left!, right!] };
    }

    return left;
  }

  private parseMulDiv(): ParsedFormula | null {
    let left = this.parsePower();

    while (this.pos < this.tokens.length && '*/%'.includes(this.tokens[this.pos]?.[0] || '')) {
      const op = this.tokens[this.pos++];
      const right = this.parsePower();
      left = { type: 'operator', value: op, children: [left!, right!] };
    }

    return left;
  }

  private parsePower(): ParsedFormula | null {
    let left = this.parseUnary();

    if (this.pos < this.tokens.length && this.tokens[this.pos] === '^') {
      const op = this.tokens[this.pos++];
      const right = this.parsePower();
      return { type: 'operator', value: op, children: [left!, right!] };
    }

    return left;
  }

  private parseUnary(): ParsedFormula | null {
    if (this.tokens[this.pos] === '-') {
      this.pos++;
      const operand = this.parseUnary();
      return { type: 'operator', value: 'neg', children: [operand!] };
    }
    return this.parsePrimary();
  }

  private parsePrimary(): ParsedFormula | null {
    const token = this.tokens[this.pos];

    if (token === '(') {
      this.pos++;
      const expr = this.parseExpression();
      if (this.tokens[this.pos] === ')') this.pos++;
      return expr;
    }

    if (/^[0-9.]+$/.test(token)) {
      this.pos++;
      return { type: 'number', value: token };
    }

    if (token?.startsWith('"')) {
      this.pos++;
      return { type: 'string', value: token.slice(1, -1) };
    }

    if (FUNCTIONS[token]) {
      return this.parseFunction();
    }

    if (/^[a-zA-Z_]/.test(token)) {
      this.pos++;
      return { type: 'reference', value: token };
    }

    return null;
  }

  private parseFunction(): ParsedFormula {
    const name = this.tokens[this.pos++];
    const args: ParsedFormula[] = [];

    if (this.tokens[this.pos] === '(') {
      this.pos++;
      
      if (this.tokens[this.pos] !== ')') {
        args.push(this.parseExpression()!);
        while (this.tokens[this.pos] === ',') {
          this.pos++;
          args.push(this.parseExpression()!);
        }
      }

      if (this.tokens[this.pos] === ')') this.pos++;
    }

    return { type: 'function', value: name, children: args };
  }
}

function evaluate(ast: ParsedFormula, context: Record<string, number>): number {
  switch (ast.type) {
    case 'number':
      return parseFloat(ast.value);

    case 'reference':
      return context[ast.value.toUpperCase()] ?? 0;

    case 'string':
      return 0;

    case 'operator':
      if (ast.value === 'neg') {
        return -evaluate(ast.children![0], context);
      }
      const left = evaluate(ast.children![0], context);
      const right = evaluate(ast.children![1], context);
      
      if (COMPARISON_OPS[ast.value]) {
        return COMPARISON_OPS[ast.value](left, right);
      }
      return OPERATORS[ast.value]?.fn(left, right) ?? NaN;

    case 'function':
      const fn = FUNCTIONS[ast.value];
      if (!fn) return NaN;
      const args = ast.children?.map(c => evaluate(c, context)) ?? [];
      return fn.fn(...args);

    default:
      return NaN;
  }
}

export function FormulaEngine() {
  const { rows, columns, columnTypes, numericColumns } = useAnalytics();
  const [formula, setFormula] = useState('SUM(A, B) + C');
  const [columnValues, setColumnValues] = useState<Record<string, number[]>>({});
  const [previewResult, setPreviewResult] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  const extractReferences = useCallback((formulaStr: string): string[] => {
    const matches = formulaStr.match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || [];
    const functions = Object.keys(FUNCTIONS);
    return [...new Set(matches.filter(m => !functions.includes(m.toUpperCase())))];
  }, []);

  useMemo(() => {
    const refs = extractReferences(formula);
    const values: Record<string, number[]> = {};
    
    refs.forEach(ref => {
      const col = ref.toUpperCase();
      values[col] = rows.map(r => {
        const v = r[Object.keys(r).find(k => k.toUpperCase() === col)];
        return Number(v) || 0;
      });
    });

    setColumnValues(values);
  }, [formula, rows, extractReferences]);

  const evaluateFormula = useCallback(() => {
    try {
      setError(null);
      const tokenizer = new FormulaTokenizer(formula);
      const tokens = tokenizer.tokens();
      const parser = new FormulaParser(tokens);
      const ast = parser.parse();

      if (!ast) {
        setError('Invalid formula');
        setPreviewResult(null);
        return;
      }

      const refs = extractReferences(formula);
      const context: Record<string, number> = {};
      refs.forEach(ref => {
        context[ref.toUpperCase()] = columnValues[ref.toUpperCase()]?.[0] || 0;
      });

      const result = evaluate(ast, context);
      setPreviewResult(isNaN(result) ? null : result);
    } catch (e) {
      setError(String(e));
      setPreviewResult(null);
    }
  }, [formula, columnValues, extractReferences]);

  useMemo(() => {
    evaluateFormula();
  }, [evaluateFormula]);

  const applyToColumn = (columnName: string) => {
    try {
      const tokenizer = new FormulaTokenizer(formula);
      const tokens = tokenizer.tokens();
      const parser = new FormulaParser(tokens);
      const ast = parser.parse();

      if (!ast) return;

      const refs = extractReferences(formula);
      const results: number[] = [];

      for (let i = 0; i < rows.length; i++) {
        const context: Record<string, number> = {};
        refs.forEach(ref => {
          const col = ref.toUpperCase();
          const colData = rows.map(r => Number(r[Object.keys(r).find(k => k.toUpperCase() === col)]) || 0);
          context[col] = colData[i] || 0;
        });
        results.push(evaluate(ast, context));
      }

      console.log(`Results for ${columnName}:`, results);
    } catch (e) {
      console.error('Error applying formula:', e);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="border-b bg-card p-4">
        <div className="flex items-center gap-2 mb-4">
          <Calculator className="w-5 h-5" />
          <h2 className="text-lg font-semibold">Formula Engine</h2>
          <button
            onClick={() => setShowHelp(!showHelp)}
            className="ml-auto p-2 hover:bg-muted rounded-lg"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>

        <div className="relative">
          <input
            type="text"
            value={formula}
            onChange={(e) => setFormula(e.target.value)}
            placeholder="Enter formula (e.g., SUM(A) + B * 2)"
            className="w-full p-3 border rounded-lg font-mono text-lg bg-background"
          />
          {previewResult !== null && !error && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2 bg-green-100 text-green-800 px-3 py-1 rounded-full">
              <Check className="w-4 h-4" />
              <span className="font-mono font-medium">{previewResult.toFixed(4)}</span>
            </div>
          )}
          {error && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2 bg-red-100 text-red-800 px-3 py-1 rounded-full">
              <X className="w-4 h-4" />
              <span className="text-sm">Error</span>
            </div>
          )}
        </div>

        {showHelp && (
          <div className="mt-4 p-4 bg-muted rounded-lg text-sm">
            <h3 className="font-medium mb-2">Available Functions:</h3>
            <div className="grid grid-cols-4 gap-2">
              {Object.entries(FUNCTIONS).map(([name, info]) => (
                <div key={name} className="p-2 bg-card rounded">
                  <code className="text-primary">{name}({info.args === 'n' ? '...' : info.args})</code>
                  <p className="text-xs text-muted-foreground">{info.description}</p>
                </div>
              ))}
            </div>
            <h3 className="font-medium mb-2 mt-4">Operators:</h3>
            <div className="flex gap-4">
              {['+', '-', '*', '/', '%', '^'].map(op => (
                <span key={op} className="p-2 bg-card rounded"><code>{op}</code></span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-1/2 p-4 overflow-auto border-r">
          <h3 className="font-medium mb-3">Column References</h3>
          <div className="space-y-2">
            {numericColumns.map(col => (
              <div key={col} className="p-3 border rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-sm">{col.toUpperCase()}</span>
                  <span className="text-xs text-muted-foreground">
                    {columnValues[col.toUpperCase()]?.slice(0, 3).join(', ')}...
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setFormula(prev => prev + (prev ? ' + ' : '') + col.toUpperCase())}
                    className="text-xs px-2 py-1 bg-primary text-primary-foreground rounded"
                  >
                    Insert
                  </button>
                  <button
                    onClick={() => applyToColumn(col)}
                    className="text-xs px-2 py-1 border rounded hover:bg-muted"
                  >
                    Apply
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="w-1/2 p-4 overflow-auto">
          <h3 className="font-medium mb-3">Quick Functions</h3>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Sum', fn: 'SUM(A, B, C)' },
              { label: 'Average', fn: 'AVG(A)' },
              { label: 'Count', fn: 'COUNT(A)' },
              { label: 'Min/Max', fn: 'MAX(A) - MIN(A)' },
              { label: 'Percent', fn: 'A / SUM(A, B, C) * 100' },
              { label: 'Z-Score', fn: '(A - AVG(A)) / STDDEV(A)' },
              { label: 'Conditional', fn: 'IF(A > 10, B * 2, B)' },
              { label: 'Compound', fn: 'POW(1 + A/100, B)' },
            ].map(item => (
              <button
                key={item.label}
                onClick={() => setFormula(item.fn)}
                className="p-3 border rounded-lg text-left hover:border-primary transition-colors"
              >
                <span className="text-sm font-medium">{item.label}</span>
                <code className="block text-xs text-muted-foreground mt-1">{item.fn}</code>
              </button>
            ))}
          </div>

          <h3 className="font-medium mb-3 mt-6">Formula Tokens</h3>
          <div className="flex flex-wrap gap-2">
            {['(', ')', ',', '+', '-', '*', '/', '^', '>', '<', '=', '!='].map(token => (
              <button
                key={token}
                onClick={() => setFormula(prev => prev + token)}
                className="px-3 py-1 border rounded font-mono hover:bg-muted"
              >
                {token}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
