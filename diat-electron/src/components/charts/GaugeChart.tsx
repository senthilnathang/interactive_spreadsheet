import React from 'react';

interface GaugeChartProps {
  value: number;
  min?: number;
  max?: number;
  label?: string;
  unit?: string;
  thresholds?: { value: number; color: string }[];
  size?: number;
}

export function GaugeChart({ 
  value, 
  min = 0, 
  max = 100, 
  label,
  unit = '%',
  thresholds,
  size = 200 
}: GaugeChartProps) {
  const percentage = Math.min(Math.max((value - min) / (max - min), 0), 1);
  const angle = percentage * 180;
  
  const getColor = () => {
    if (thresholds) {
      for (const t of thresholds.sort((a, b) => b.value - a.value)) {
        if (value >= t.value) return t.color;
      }
    }
    if (percentage < 0.33) return '#22c55e';
    if (percentage < 0.66) return '#f59e0b';
    return '#ef4444';
  };

  const color = getColor();
  const radius = size / 2 - 20;
  const circumference = Math.PI * radius;
  const strokeDashoffset = circumference * (1 - percentage);

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size / 2 + 40} viewBox={`0 0 ${size} ${size / 2 + 40}`}>
        <defs>
          <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <stop offset="100%" stopColor={color} stopOpacity="1" />
          </linearGradient>
        </defs>

        <path
          d={`M 20 ${size / 2} A ${radius} ${radius} 0 0 1 ${size - 20} ${size / 2}`}
          fill="none"
          stroke="#334155"
          strokeWidth="16"
          strokeLinecap="round"
        />

        <path
          d={`M 20 ${size / 2} A ${radius} ${radius} 0 0 1 ${size - 20} ${size / 2}`}
          fill="none"
          stroke={color}
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: 'stroke-dashoffset 1s ease-out' }}
        />

        {[0, 0.25, 0.5, 0.75, 1].map((tick, i) => {
          const tickAngle = tick * Math.PI;
          const x1 = size / 2 + (radius - 25) * Math.cos(tickAngle);
          const y1 = size / 2 - (radius - 25) * Math.sin(tickAngle);
          const x2 = size / 2 + (radius + 10) * Math.cos(tickAngle);
          const y2 = size / 2 - (radius + 10) * Math.sin(tickAngle);
          return (
            <g key={i}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#64748b" strokeWidth="2" />
              <text
                x={size / 2 + (radius + 25) * Math.cos(tickAngle)}
                y={size / 2 - (radius + 25) * Math.sin(tickAngle)}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-slate-400"
                style={{ fontSize: '10px' }}
              >
                {Math.round(min + tick * (max - min))}
              </text>
            </g>
          );
        })}

        <text
          x={size / 2}
          y={size / 2 - 20}
          textAnchor="middle"
          className="fill-slate-200 font-bold"
          style={{ fontSize: '32px' }}
        >
          {value.toLocaleString()}
          <tspan style={{ fontSize: '16px' }}>{unit}</tspan>
        </text>

        {label && (
          <text
            x={size / 2}
            y={size / 2 + 10}
            textAnchor="middle"
            className="fill-slate-400"
            style={{ fontSize: '14px' }}
          >
            {label}
          </text>
        )}
      </svg>
    </div>
  );
}
