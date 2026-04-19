import React, { useMemo } from 'react';

interface TreemapData {
  label: string;
  value: number;
  children?: TreemapData[];
}

interface TreemapChartProps {
  data: TreemapData[];
  colorScheme?: string[];
  showLabels?: boolean;
}

interface TreemapRect {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  value: number;
  color: string;
  depth: number;
}

function squarify(
  items: TreemapData[],
  x: number,
  y: number,
  width: number,
  height: number,
  colors: string[],
  depth: number = 0
): TreemapRect[] {
  if (items.length === 0 || width <= 0 || height <= 0) return [];
  
  const total = items.reduce((sum, item) => sum + item.value, 0);
  if (total === 0) return [];

  const rects: TreemapRect[] = [];
  const sorted = [...items].sort((a, b) => b.value - a.value);
  
  let currentX = x;
  let currentY = y;
  let remainingWidth = width;
  let remainingHeight = height;
  let remainingTotal = total;

  for (let i = 0; i < sorted.length; i++) {
    const item = sorted[i];
    const ratio = item.value / remainingTotal;
    
    const isHorizontal = remainingWidth > remainingHeight;
    
    let rectWidth: number;
    let rectHeight: number;
    
    if (isHorizontal) {
      rectWidth = remainingWidth * ratio;
      rectHeight = remainingHeight;
    } else {
      rectWidth = remainingWidth;
      rectHeight = remainingHeight * ratio;
    }

    if (rectWidth > 1 && rectHeight > 1) {
      rects.push({
        x: currentX,
        y: currentY,
        width: rectWidth,
        height: rectHeight,
        label: item.label,
        value: item.value,
        color: colors[i % colors.length],
        depth,
      });

      if (isHorizontal) {
        currentX += rectWidth;
        remainingWidth -= rectWidth;
      } else {
        currentY += rectHeight;
        remainingHeight -= rectHeight;
      }
    }

    remainingTotal -= item.value;
  }

  return rects;
}

export function TreemapChart({ data, colorScheme, showLabels = true }: TreemapChartProps) {
  const colors = colorScheme || ['#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6'];
  
  const rects = useMemo(() => {
    return squarify(data, 0, 0, 100, 100, colors);
  }, [data, colors]);

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="none">
      <defs>
        {colors.map((color, i) => (
          <linearGradient key={i} id={`treemap-grad-${i}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity="1" />
            <stop offset="100%" stopColor={color} stopOpacity="0.7" />
          </linearGradient>
        ))}
      </defs>
      
      {rects.map((rect, idx) => (
        <g key={idx}>
          <rect
            x={rect.x + 0.2}
            y={rect.y + 0.2}
            width={Math.max(0, rect.width - 0.4)}
            height={Math.max(0, rect.height - 0.4)}
            fill={`url(#treemap-grad-${idx % colors.length})`}
            stroke="#1e293b"
            strokeWidth="0.3"
            className="transition-all hover:opacity-80 cursor-pointer"
          >
            <title>{`${rect.label}: ${rect.value.toLocaleString()}`}</title>
          </rect>
          
          {showLabels && rect.width > 8 && rect.height > 6 && (
            <text
              x={rect.x + rect.width / 2}
              y={rect.y + rect.height / 2 - 1}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-white pointer-events-none"
              style={{ fontSize: rect.width > 15 && rect.height > 12 ? '3px' : '2px' }}
            >
              {rect.label.length > rect.width / 1.5 
                ? rect.label.slice(0, Math.floor(rect.width / 1.5)) + '...' 
                : rect.label}
            </text>
          )}
          
          {showLabels && rect.width > 10 && rect.height > 10 && (
            <text
              x={rect.x + rect.width / 2}
              y={rect.y + rect.height / 2 + 3}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-white/70 pointer-events-none"
              style={{ fontSize: '2px' }}
            >
              {rect.value.toLocaleString()}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
