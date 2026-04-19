import React, { useMemo } from 'react';

interface CandlestickData {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

interface CandlestickChartProps {
  data: CandlestickData[];
  showVolume?: boolean;
  showGrid?: boolean;
  risingColor?: string;
  fallingColor?: string;
}

export function CandlestickChart({
  data,
  showVolume = true,
  showGrid = true,
  risingColor = '#22c55e',
  fallingColor = '#ef4444'
}: CandlestickChartProps) {
  const chartData = data.slice(0, 50);
  
  const { candles, volumeBars, yScale, volumeScale, gridLines } = useMemo(() => {
    if (chartData.length === 0) {
      return { candles: [], volumeBars: [], yScale: { min: 0, max: 100 }, gridLines: [], volumeScale: { max: 100 } };
    }
    
    const highs = chartData.map(d => d.high);
    const lows = chartData.map(d => d.low);
    const minPrice = Math.min(...lows);
    const maxPrice = Math.max(...highs);
    const priceRange = maxPrice - minPrice || 1;
    const pricePadding = priceRange * 0.1;
    
    const yScale = {
      min: minPrice - pricePadding,
      max: maxPrice + pricePadding,
      range: priceRange + pricePadding * 2
    };
    
    const volumes = chartData.map(d => d.volume || 0);
    const maxVolume = Math.max(...volumes, 1);
    
    const volumeScale = { max: maxVolume };
    
    const candleWidth = 100 / chartData.length * 0.7;
    const gap = 100 / chartData.length * 0.3;
    
    const candles = chartData.map((d, idx) => {
      const x = (idx / chartData.length) * 100 + gap / 2;
      const isRising = d.close >= d.open;
      const color = isRising ? risingColor : fallingColor;
      
      const bodyTop = yScale.min + ((yScale.max - Math.max(d.open, d.close)) / yScale.range) * 100;
      const bodyBottom = yScale.min + ((yScale.max - Math.min(d.open, d.close)) / yScale.range) * 100;
      const bodyHeight = Math.max(bodyBottom - bodyTop, 0.2);
      
      const wickTop = yScale.min + ((yScale.max - d.high) / yScale.range) * 100;
      const wickBottom = yScale.min + ((yScale.max - d.low) / yScale.range) * 100;
      
      return {
        x,
        width: candleWidth,
        bodyY: bodyTop,
        bodyHeight,
        wickTop,
        wickBottom,
        color,
        isRising,
        date: d.date,
        open: d.open,
        high: d.high,
        low: d.low,
        close: d.close,
      };
    });
    
    const volumeBars = chartData.map((d, idx) => {
      const x = (idx / chartData.length) * 100 + gap / 2;
      const volumeHeight = ((d.volume || 0) / volumeScale.max) * 20;
      const isRising = d.close >= d.open;
      
      return {
        x,
        width: candleWidth,
        y: 85 - volumeHeight,
        height: volumeHeight,
        color: isRising ? risingColor : fallingColor,
      };
    });
    
    const gridLines = [];
    for (let i = 0; i <= 4; i++) {
      const y = i * 20;
      const price = yScale.max - (i / 4) * yScale.range;
      gridLines.push({ y, price });
    }
    
    return { candles, volumeBars, yScale, volumeScale, gridLines };
  }, [chartData, risingColor, fallingColor]);
  
  const padding = showVolume ? 5 : 10;
  
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
      {showGrid && (
        <g className="stroke-slate-700" strokeWidth="0.2">
          {gridLines.map((line, idx) => (
            <g key={idx}>
              <line x1={padding} y1={line.y} x2={95} y2={line.y} />
              <text
                x={padding - 0.5}
                y={line.y}
                textAnchor="end"
                dominantBaseline="middle"
                className="fill-slate-500"
                style={{ fontSize: '2px' }}
              >
                {line.price.toFixed(1)}
              </text>
            </g>
          ))}
        </g>
      )}
      
      <g transform={`translate(0, ${showVolume ? 0 : 5}) scale(1, ${showVolume ? 1 : 0.85})`}>
        {candles.map((candle, idx) => (
          <g key={idx}>
            <line
              x1={candle.x + candle.width / 2}
              y1={candle.wickTop}
              x2={candle.x + candle.width / 2}
              y2={candle.wickBottom}
              stroke={candle.color}
              strokeWidth="0.3"
            />
            
            <rect
              x={candle.x}
              y={candle.bodyY}
              width={candle.width}
              height={candle.bodyHeight}
              fill={candle.isRising ? candle.color : candle.color}
              stroke={candle.color}
              strokeWidth="0.2"
            >
              <title>
                {`${candle.date}\nOpen: ${candle.open}\nHigh: ${candle.high}\nLow: ${candle.low}\nClose: ${candle.close}`}
              </title>
            </rect>
          </g>
        ))}
      </g>
      
      {showVolume && (
        <g transform="translate(0, 0)">
          <line x1={padding} y1={85} x2={95} y2={85} className="stroke-slate-600" strokeWidth="0.2" />
          <text
            x={padding - 0.5}
            y={82}
            textAnchor="end"
            dominantBaseline="middle"
            className="fill-slate-500"
            style={{ fontSize: '2px' }}
          >
            Vol
          </text>
          {volumeBars.map((bar, idx) => (
            <rect
              key={idx}
              x={bar.x}
              y={bar.y}
              width={bar.width}
              height={bar.height}
              fill={bar.color}
              fillOpacity="0.5"
            >
              <title>{`Volume: ${bar.height.toFixed(0)}`}</title>
            </rect>
          ))}
        </g>
      )}
      
      {chartData.length > 0 && (
        <text
          x={50}
          y={98}
          textAnchor="middle"
          className="fill-slate-500"
          style={{ fontSize: '2px' }}
        >
          {chartData[0]?.date} — {chartData[chartData.length - 1]?.date}
        </text>
      )}
    </svg>
  );
}
