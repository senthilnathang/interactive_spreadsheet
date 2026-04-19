import { useRef, useCallback, useMemo, memo } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';

interface VirtualTableProps {
  data: Record<string, unknown>[];
  columns: string[];
  onRowClick?: (row: Record<string, unknown>) => void;
  onRowDoubleClick?: (row: Record<string, unknown>) => void;
  rowHeight?: number;
  maxHeight?: number;
}

export const VirtualTable = memo(function VirtualTable({
  data,
  columns,
  onRowClick,
  onRowDoubleClick,
  rowHeight = 40,
  maxHeight = 600,
}: VirtualTableProps) {
  const parentRef = useRef<HTMLDivElement>(null);

  const rowVirtualizer = useVirtualizer({
    count: data.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => rowHeight,
    overscan: 10,
  });

  const virtualRows = rowVirtualizer.getVirtualItems();
  const totalSize = rowVirtualizer.getTotalSize();

  const formatCell = useCallback((value: unknown): string => {
    if (value === null || value === undefined) return '';
    if (typeof value === 'number') {
      return Number.isInteger(value) ? value.toLocaleString() : value.toFixed(4);
    }
    return String(value);
  }, []);

  const paddingRow = useMemo(() => {
    return (
      <div
        style={{
          height: `${virtualRows[0]?.start ?? 0}px`,
          width: '100%',
        }}
      />
    );
  }, [virtualRows]);

  const paddingBottom = useMemo(() => {
    const lastItem = virtualRows[virtualRows.length - 1];
    return (
      <div
        style={{
          height: `${lastItem ? totalSize - lastItem.end : 0}px`,
          width: '100%',
        }}
      />
    );
  }, [virtualRows, totalSize]);

  if (columns.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        No data to display
      </div>
    );
  }

  return (
    <div className="border rounded-lg overflow-hidden">
      <div 
        ref={parentRef}
        className="overflow-auto"
        style={{ maxHeight }}
      >
        <div className="sticky top-0 z-10 flex bg-muted border-b">
          {columns.map((col) => (
            <div
              key={col}
              className="px-3 py-2 font-medium text-sm truncate"
              style={{ 
                width: 150, 
                minWidth: 150,
                maxWidth: 200,
              }}
              title={col}
            >
              {col}
            </div>
          ))}
        </div>

        <div
          style={{
            height: `${totalSize}px`,
            width: '100%',
            position: 'relative',
          }}
        >
          {paddingRow}
          
          {virtualRows.map((virtualRow) => {
            const row = data[virtualRow.index];
            return (
              <div
                key={virtualRow.key}
                className="absolute top-0 left-0 w-full flex hover:bg-muted/50 transition-colors cursor-pointer"
                style={{
                  height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                }}
                onClick={() => onRowClick?.(row)}
                onDoubleClick={() => onRowDoubleClick?.(row)}
              >
                {columns.map((col) => (
                  <div
                    key={col}
                    className="px-3 py-2 text-sm border-b border-r truncate"
                    style={{ 
                      width: 150, 
                      minWidth: 150,
                      maxWidth: 200,
                    }}
                    title={formatCell(row[col])}
                  >
                    {formatCell(row[col])}
                  </div>
                ))}
              </div>
            );
          })}
          
          {paddingBottom}
        </div>
      </div>

      <div className="px-3 py-2 bg-muted border-t text-xs text-muted-foreground">
        Showing {data.length.toLocaleString()} rows
      </div>
    </div>
  );
});
