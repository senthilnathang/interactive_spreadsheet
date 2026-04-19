/**
 * Correlation matrix computation functions
 */

import { mean } from './stats';

export interface CorrelationMatrix {
  columns: string[];
  matrix: number[][];
  maxCorrelation: number;
  minCorrelation: number;
  strongCorrelations: CorrelationPair[];
  moderateCorrelations: CorrelationPair[];
}

export interface CorrelationPair {
  col1: string;
  col2: string;
  correlation: number;
  strength: 'strong' | 'moderate' | 'weak';
}

function filterPairedNumeric(
  x: unknown[],
  y: unknown[]
): { x: number[]; y: number[] } {
  const paired: { x: number[]; y: number[] } = { x: [], y: [] };
  
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const xVal = Number(x[i]);
    const yVal = Number(y[i]);
    
    if (!isNaN(xVal) && !isNaN(yVal)) {
      paired.x.push(xVal);
      paired.y.push(yVal);
    }
  }
  
  return paired;
}

export function pearsonCorrelation(x: number[], y: number[]): number {
  if (x.length === 0 || y.length === 0 || x.length !== y.length) {
    return 0;
  }
  
  if (x.length < 2) return 0;
  
  const n = x.length;
  const meanX = mean(x);
  const meanY = mean(y);
  
  let numerator = 0;
  let sumXSquared = 0;
  let sumYSquared = 0;
  
  for (let i = 0; i < n; i++) {
    const xDiff = x[i] - meanX;
    const yDiff = y[i] - meanY;
    numerator += xDiff * yDiff;
    sumXSquared += xDiff * xDiff;
    sumYSquared += yDiff * yDiff;
  }
  
  const denominator = Math.sqrt(sumXSquared * sumYSquared);
  
  if (denominator === 0) return 0;
  
  return numerator / denominator;
}

export function buildCorrelationMatrix(
  data: Record<string, unknown[]>
): CorrelationMatrix {
  const columns = Object.keys(data);
  
  if (columns.length < 2) {
    return {
      columns,
      matrix: [],
      maxCorrelation: 0,
      minCorrelation: 0,
      strongCorrelations: [],
      moderateCorrelations: [],
    };
  }
  
  const matrix: number[][] = [];
  const strongCorrelations: CorrelationPair[] = [];
  const moderateCorrelations: CorrelationPair[] = [];
  
  let maxCorrelation = -1;
  let minCorrelation = 1;
  
  for (let i = 0; i < columns.length; i++) {
    const row: number[] = [];
    
    for (let j = 0; j < columns.length; j++) {
      if (i === j) {
        row.push(1);
      } else if (j < i) {
        row.push(matrix[j][i]);
      } else {
        const paired = filterPairedNumeric(data[columns[i]], data[columns[j]]);
        const correlation = pearsonCorrelation(paired.x, paired.y);
        row.push(correlation);
        
        maxCorrelation = Math.max(maxCorrelation, Math.abs(correlation));
        minCorrelation = Math.min(minCorrelation, correlation);
        
        const absCorr = Math.abs(correlation);
        if (absCorr >= 0.8 && i !== j) {
          strongCorrelations.push({
            col1: columns[i],
            col2: columns[j],
            correlation,
            strength: 'strong',
          });
        } else if (absCorr >= 0.5 && i !== j) {
          moderateCorrelations.push({
            col1: columns[i],
            col2: columns[j],
            correlation,
            strength: 'moderate',
          });
        }
      }
    }
    
    matrix.push(row);
  }
  
  strongCorrelations.sort(
    (a, b) => Math.abs(b.correlation) - Math.abs(a.correlation)
  );
  moderateCorrelations.sort(
    (a, b) => Math.abs(b.correlation) - Math.abs(a.correlation)
  );
  
  return {
    columns,
    matrix,
    maxCorrelation,
    minCorrelation,
    strongCorrelations,
    moderateCorrelations,
  };
}

export function getCorrelationColor(correlation: number): string {
  if (correlation > 0) {
    const intensity = Math.abs(correlation);
    const r = Math.round(255 * (1 - intensity));
    const g = Math.round(255 * (1 - intensity * 0.3));
    const b = 255;
    return `rgb(${r}, ${g}, ${b})`;
  } else {
    const intensity = Math.abs(correlation);
    const r = 255;
    const g = Math.round(255 * (1 - intensity * 0.3));
    const b = Math.round(255 * (1 - intensity));
    return `rgb(${r}, ${g}, ${b})`;
  }
}

export function getCorrelationStrength(
  correlation: number
): 'strong_positive' | 'moderate_positive' | 'weak' | 'moderate_negative' | 'strong_negative' {
  const absCorr = Math.abs(correlation);
  
  if (correlation > 0) {
    if (absCorr >= 0.8) return 'strong_positive';
    if (absCorr >= 0.5) return 'moderate_positive';
    return 'weak';
  } else {
    if (absCorr >= 0.8) return 'strong_negative';
    if (absCorr >= 0.5) return 'moderate_negative';
    return 'weak';
  }
}

export function interpretCorrelation(correlation: number): string {
  const absCorr = Math.abs(correlation);
  const direction = correlation >= 0 ? 'positive' : 'negative';
  
  if (absCorr >= 0.9) {
    return `Very strong ${direction} correlation`;
  } else if (absCorr >= 0.7) {
    return `Strong ${direction} correlation`;
  } else if (absCorr >= 0.5) {
    return `Moderate ${direction} correlation`;
  } else if (absCorr >= 0.3) {
    return `Weak ${direction} correlation`;
  } else {
    return 'Very weak or no correlation';
  }
}
