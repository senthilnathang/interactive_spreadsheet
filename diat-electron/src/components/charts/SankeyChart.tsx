import React, { useMemo } from 'react';

interface SankeyNode {
  id: string;
  label: string;
  color?: string;
}

interface SankeyLink {
  source: string;
  target: string;
  value: number;
  color?: string;
}

interface SankeyChartProps {
  nodes: SankeyNode[];
  links: SankeyLink[];
  width?: number;
  height?: number;
}

interface LayoutNode {
  id: string;
  label: string;
  x: number;
  y: number;
  height: number;
  color: string;
}

interface LayoutLink {
  source: LayoutNode;
  target: LayoutNode;
  value: number;
  path: string;
  color: string;
}

export function SankeyChart({ nodes, links, width = 100, height = 100 }: SankeyChartProps) {
  const colors = ['#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6'];
  
  const { layoutNodes, layoutLinks } = useMemo(() => {
    const nodeMap = new Map<string, SankeyNode>();
    nodes.forEach(n => nodeMap.set(n.id, n));
    
    const outgoing = new Map<string, number>();
    const incoming = new Map<string, number>();
    
    links.forEach(link => {
      outgoing.set(link.source, (outgoing.get(link.source) || 0) + link.value);
      incoming.set(link.target, (incoming.get(link.target) || 0) + link.value);
    });
    
    const nodeValues = new Map<string, number>();
    nodes.forEach(n => {
      const out = outgoing.get(n.id) || 0;
      const inc = incoming.get(n.id) || 0;
      nodeValues.set(n.id, Math.max(out, inc, 1));
    });
    
    const totalValue = Array.from(nodeValues.values()).reduce((a, b) => a + b, 0);
    const padding = 10;
    const usableHeight = height - padding * 2;
    
    const layoutNodes: LayoutNode[] = [];
    const sortedNodes = [...nodes].sort((a, b) => {
      const aOut = outgoing.get(a.id) || 0;
      const bOut = outgoing.get(b.id) || 0;
      return bOut - aOut;
    });
    
    let yOffset = padding;
    sortedNodes.forEach((node, idx) => {
      const value = nodeValues.get(node.id) || 1;
      const nodeHeight = (value / totalValue) * usableHeight * 2;
      layoutNodes.push({
        id: node.id,
        label: node.label,
        x: node.id.includes('->') ? width - 15 : 5,
        y: yOffset,
        height: Math.max(nodeHeight, 3),
        color: node.color || colors[idx % colors.length],
      });
      yOffset += nodeHeight + 2;
    });
    
    const layoutLinks: LayoutLink[] = [];
    links.forEach((link, idx) => {
      const source = layoutNodes.find(n => n.id === link.source);
      const target = layoutNodes.find(n => n.id === link.target);
      
      if (!source || !target) return;
      
      const totalSourceOut = outgoing.get(link.source) || 1;
      const totalTargetIn = incoming.get(link.target) || 1;
      
      const sourceRatio = links
        .filter(l => l.source === link.source)
        .reduce((sum, l, i, arr) => sum + (i < links.indexOf(link) ? l.value / totalSourceOut : 0), 0);
      
      const targetRatio = links
        .filter(l => l.target === link.target)
        .reduce((sum, l, i, arr) => sum + (i < links.indexOf(link) ? l.value / totalTargetIn : 0), 0);
      
      const linkHeight = (link.value / Math.max(totalSourceOut, totalTargetIn)) * Math.min(source.height, target.height);
      
      const sourceY = source.y + source.height * sourceRatio;
      const targetY = target.y + target.height * targetRatio;
      
      const path = `
        M ${source.x + 10} ${sourceY}
        C ${source.x + 30} ${sourceY}, ${target.x - 30} ${targetY}, ${target.x} ${targetY}
        L ${target.x} ${targetY + linkHeight}
        C ${target.x - 30} ${targetY + linkHeight}, ${source.x + 30} ${sourceY + linkHeight}, ${source.x + 10} ${sourceY + linkHeight}
        Z
      `;
      
      layoutLinks.push({
        source,
        target,
        value: link.value,
        path,
        color: link.color || colors[idx % colors.length],
      });
    });
    
    return { layoutNodes, layoutLinks };
  }, [nodes, links, width, height, colors]);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full" preserveAspectRatio="xMidYMid meet">
      <defs>
        {layoutLinks.map((link, idx) => (
          <linearGradient key={idx} id={`sankey-grad-${idx}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={link.source.color} stopOpacity="0.6" />
            <stop offset="100%" stopColor={link.target.color} stopOpacity="0.6" />
          </linearGradient>
        ))}
      </defs>
      
      {layoutLinks.map((link, idx) => (
        <path
          key={idx}
          d={link.path}
          fill={`url(#sankey-grad-${idx})`}
          strokeWidth="0.2"
          className="transition-all hover:opacity-80"
        >
          <title>{`${link.source.label} → ${link.target.label}: ${link.value}`}</title>
        </path>
      ))}
      
      {layoutNodes.map((node, idx) => (
        <g key={idx}>
          <rect
            x={node.x}
            y={node.y}
            width="10"
            height={node.height}
            fill={node.color}
            rx="1"
          >
            <title>{`${node.label}: ${node.height.toFixed(1)}`}</title>
          </rect>
          <text
            x={node.x < 50 ? node.x : node.x - 1}
            y={node.y + node.height / 2}
            textAnchor={node.x < 50 ? 'end' : 'start'}
            dominantBaseline="middle"
            className="fill-slate-300 pointer-events-none"
            style={{ fontSize: '3px' }}
          >
            {node.label.length > 12 ? node.label.slice(0, 12) + '...' : node.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
