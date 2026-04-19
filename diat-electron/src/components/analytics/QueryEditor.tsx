import { useState, useCallback, useRef, useMemo } from 'react';
import {
  Play,
  Square,
  Clock,
  Copy,
  Check,
  ChevronUp,
  ChevronDown,
  Trash2,
  Download,
  Table2,
  AlertCircle,
  Loader2,
  Database,
} from 'lucide-react';
import { useDataModel } from '@/context/DataModelContext';
import type { QueryResult } from '@/types/datasource.types';

interface QueryHistoryItem {
  id: string;
  query: string;
  timestamp: number;
  duration: number;
  rowCount: number;
  error?: string;
}

export function QueryEditor() {
  const { dataModel, executeQuery } = useDataModel();
  const [query, setQuery] = useState('SELECT * FROM data LIMIT 100');
  const [result, setResult] = useState<QueryResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<QueryHistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [copied, setCopied] = useState(false);
  const [editorHeight, setEditorHeight] = useState(200);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const resizeRef = useRef<{ startY: number; startHeight: number } | null>(null);

  const handleRun = useCallback(async () => {
    if (!query.trim() || isRunning) return;
    setIsRunning(true);
    setError(null);

    const startTime = performance.now();
    try {
      const res = await executeQuery(query);
      const duration = performance.now() - startTime;
      setResult(res);
      setHistory(prev => [{
        id: Date.now().toString(36),
        query: query.trim(),
        timestamp: Date.now(),
        duration,
        rowCount: res.rowCount,
      }, ...prev].slice(0, 50));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Query execution failed';
      setError(msg);
      setHistory(prev => [{
        id: Date.now().toString(36),
        query: query.trim(),
        timestamp: Date.now(),
        duration: performance.now() - startTime,
        rowCount: 0,
        error: msg,
      }, ...prev].slice(0, 50));
    } finally {
      setIsRunning(false);
    }
  }, [query, isRunning, executeQuery]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRun();
    }
  }, [handleRun]);

  const handleCopy = useCallback(async () => {
    if (!result) return;
    const header = result.columns.join('\t');
    const rows = result.rows.map(r => result.columns.map(c => String(r[c] ?? '')).join('\t'));
    await navigator.clipboard.writeText([header, ...rows].join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [result]);

  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    resizeRef.current = { startY: e.clientY, startHeight: editorHeight };

    const onMove = (ev: MouseEvent) => {
      if (!resizeRef.current) return;
      const delta = ev.clientY - resizeRef.current.startY;
      setEditorHeight(Math.max(100, Math.min(500, resizeRef.current.startHeight + delta)));
    };
    const onUp = () => {
      resizeRef.current = null;
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }, [editorHeight]);

  const columns = useMemo(() => dataModel?.columns.map(c => c.name) || [], [dataModel]);

  if (!dataModel) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground">
        <div className="text-center">
          <Database className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="text-lg font-medium">No data loaded</p>
          <p className="text-sm">Load a file or connect to a database to start querying.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Editor toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b bg-card">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">SQL Query</span>
          <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
            {dataModel.columns.length} columns &middot; {dataModel.rowCount.toLocaleString()} rows
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowHistory(!showHistory)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg transition-colors ${
              showHistory ? 'bg-primary/10 text-primary' : 'hover:bg-muted text-muted-foreground'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            History ({history.length})
          </button>
        </div>
      </div>

      {/* Editor area */}
      <div className="relative" style={{ height: editorHeight }}>
        <textarea
          ref={textareaRef}
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Write your SQL query here... (Ctrl+Enter to run)"
          spellCheck={false}
          className="w-full h-full px-4 py-3 bg-slate-950 text-slate-100 font-mono text-sm resize-none outline-none placeholder-slate-600 leading-relaxed"
        />

        {/* Autocomplete hint */}
        {columns.length > 0 && (
          <div className="absolute bottom-2 left-4 flex flex-wrap gap-1 max-w-[60%] opacity-40 pointer-events-none">
            {columns.slice(0, 8).map(col => (
              <span key={col} className="text-[10px] font-mono text-slate-500 bg-slate-800 px-1.5 py-0.5 rounded">
                {col}
              </span>
            ))}
            {columns.length > 8 && (
              <span className="text-[10px] text-slate-600">+{columns.length - 8} more</span>
            )}
          </div>
        )}

        {/* Run button overlay */}
        <div className="absolute top-2 right-3 flex items-center gap-2">
          <button
            onClick={handleRun}
            disabled={isRunning || !query.trim()}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Running...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                Run
                <kbd className="text-[9px] opacity-70 ml-1">Ctrl+Enter</kbd>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Resize handle */}
      <div
        onMouseDown={handleResizeStart}
        className="h-1.5 bg-border hover:bg-primary/30 cursor-row-resize transition-colors flex items-center justify-center"
      >
        <div className="w-8 h-0.5 bg-muted-foreground/30 rounded-full" />
      </div>

      {/* Results / History panel */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {showHistory ? (
          /* Query History */
          <div className="flex-1 overflow-auto">
            <div className="px-4 py-3 border-b bg-card flex items-center justify-between">
              <span className="text-sm font-medium">Query History</span>
              {history.length > 0 && (
                <button
                  onClick={() => setHistory([])}
                  className="text-xs text-muted-foreground hover:text-destructive flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  Clear
                </button>
              )}
            </div>
            {history.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground text-sm">
                No queries yet. Run a query to see it here.
              </div>
            ) : (
              <div className="divide-y">
                {history.map(item => (
                  <button
                    key={item.id}
                    onClick={() => { setQuery(item.query); setShowHistory(false); }}
                    className="w-full px-4 py-3 text-left hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <code className="text-xs font-mono text-foreground truncate max-w-[70%]">
                        {item.query}
                      </code>
                      <div className="flex items-center gap-2 text-[10px] text-muted-foreground flex-shrink-0">
                        <span>{item.rowCount} rows</span>
                        <span>&middot;</span>
                        <span>{item.duration.toFixed(0)}ms</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                      <Clock className="w-2.5 h-2.5" />
                      {new Date(item.timestamp).toLocaleTimeString()}
                      {item.error && (
                        <span className="text-destructive flex items-center gap-0.5">
                          <AlertCircle className="w-2.5 h-2.5" />
                          {item.error}
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Results table */
          <>
            {error && (
              <div className="px-4 py-3 bg-destructive/10 border-b border-destructive/20 flex items-center gap-2 text-destructive text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}

            {result && (
              <>
                <div className="flex items-center justify-between px-4 py-2 border-b bg-card text-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Table2 className="w-3.5 h-3.5" />
                      <span className="font-medium">{result.rowCount.toLocaleString()}</span> rows
                    </div>
                    <span className="text-muted-foreground">&middot;</span>
                    <span className="text-muted-foreground">{result.columns.length} columns</span>
                    <span className="text-muted-foreground">&middot;</span>
                    <span className="text-muted-foreground">{result.executionTime.toFixed(0)}ms</span>
                  </div>
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 px-2 py-1 text-xs text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors"
                  >
                    {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                </div>

                <div className="flex-1 overflow-auto">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-card border-b">
                      <tr>
                        <th className="px-3 py-2 text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wider w-10 border-r">
                          #
                        </th>
                        {result.columns.map(col => (
                          <th key={col} className="px-3 py-2 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider border-r last:border-r-0 whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {result.rows.map((row, i) => (
                        <tr key={i} className="hover:bg-muted/30 transition-colors">
                          <td className="px-3 py-1.5 text-[10px] text-muted-foreground font-mono border-r">
                            {i + 1}
                          </td>
                          {result.columns.map(col => (
                            <td key={col} className="px-3 py-1.5 font-mono text-xs border-r last:border-r-0 max-w-[200px] truncate">
                              {row[col] == null ? (
                                <span className="text-muted-foreground/40 italic">null</span>
                              ) : (
                                String(row[col])
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {!result && !error && (
              <div className="flex-1 flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <Play className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">Run a query to see results</p>
                  <p className="text-xs mt-1 opacity-60">Press Ctrl+Enter or click Run</p>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
