/**
 * Pure TypeScript statistical functions for data analytics
 * No external dependencies, no 'any' types
 */

export interface NumericStats {
  count: number;
  min: number;
  max: number;
  sum: number;
  mean: number;
  median: number;
  mode: number[];
  stddev: number;
  variance: number;
  skewness: number;
  kurtosis: number;
  p5: number;
  p25: number;
  p50: number;
  p75: number;
  p95: number;
  iqr: number;
  outlierCount: number;
}

export interface IQRResult {
  q1: number;
  q3: number;
  iqr: number;
  lowerBound: number;
  upperBound: number;
}

function filterNumeric(values: unknown[]): number[] {
  return values
    .map((v) => {
      if (v === null || v === undefined || v === '') return NaN;
      const num = Number(v);
      return isNaN(num) ? NaN : num;
    })
    .filter((n) => !isNaN(n));
}

function sorted(values: number[]): number[] {
  return [...values].sort((a, b) => a - b);
}

export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sortedVals = sorted(values);
  const mid = Math.floor(sortedVals.length / 2);
  return sortedVals.length % 2 !== 0
    ? sortedVals[mid]
    : (sortedVals[mid - 1] + sortedVals[mid]) / 2;
}

export function mode(values: number[]): number[] {
  if (values.length === 0) return [];
  
  const frequency: Map<number, number> = new Map();
  for (const v of values) {
    frequency.set(v, (frequency.get(v) || 0) + 1);
  }
  
  const maxFreq = Math.max(...frequency.values());
  if (maxFreq === 1) return [];
  
  return [...frequency.entries()]
    .filter(([, freq]) => freq === maxFreq)
    .map(([val]) => val);
}

export function stddev(values: number[], population = false): number {
  return Math.sqrt(variance(values, population));
}

export function variance(values: number[], population = false): number {
  if (values.length === 0) return 0;
  const avg = mean(values);
  const squaredDiffs = values.map((v) => Math.pow(v - avg, 2));
  const divisor = population ? values.length : values.length - 1;
  return squaredDiffs.reduce((acc, v) => acc + v, 0) / divisor;
}

export function skewness(values: number[]): number {
  if (values.length < 3) return 0;
  const avg = mean(values);
  const s = stddev(values);
  if (s === 0) return 0;
  
  const n = values.length;
  const sum = values.reduce((acc, v) => acc + Math.pow((v - avg) / s, 3), 0);
  return (n / ((n - 1) * (n - 2))) * sum;
}

export function kurtosis(values: number[]): number {
  if (values.length < 4) return 0;
  const avg = mean(values);
  const s = stddev(values);
  if (s === 0) return 0;
  
  const n = values.length;
  const sum = values.reduce((acc, v) => acc + Math.pow((v - avg) / s, 4), 0);
  const excessKurtosis =
    ((n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3))) * sum -
    (3 * Math.pow(n - 1, 2)) / ((n - 2) * (n - 3));
  return excessKurtosis;
}

export function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  if (p <= 0) return sorted(values)[0];
  if (p >= 100) return sorted(values)[values.length - 1];
  
  const sortedVals = sorted(values);
  const index = (p / 100) * (sortedVals.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  
  if (lower === upper) return sortedVals[lower];
  
  const fraction = index - lower;
  return sortedVals[lower] + fraction * (sortedVals[upper] - sortedVals[lower]);
}

export function iqr(values: number[]): IQRResult {
  const q1 = percentile(values, 25);
  const q3 = percentile(values, 75);
  const iqr = q3 - q1;
  
  return {
    q1,
    q3,
    iqr,
    lowerBound: q1 - 1.5 * iqr,
    upperBound: q3 + 1.5 * iqr,
  };
}

export function detectOutliers(values: number[]): number[] {
  const { lowerBound, upperBound } = iqr(values);
  return values.filter((v) => v < lowerBound || v > upperBound);
}

export function computeNumericStats(values: unknown[]): NumericStats {
  const numericValues = filterNumeric(values);
  
  if (numericValues.length === 0) {
    return {
      count: 0,
      min: 0,
      max: 0,
      sum: 0,
      mean: 0,
      median: 0,
      mode: [],
      stddev: 0,
      variance: 0,
      skewness: 0,
      kurtosis: 0,
      p5: 0,
      p25: 0,
      p50: 0,
      p75: 0,
      p95: 0,
      iqr: 0,
      outlierCount: 0,
    };
  }
  
  const sortedValues = sorted(numericValues);
  const { q1, q3, iqr: iqrValue } = iqr(numericValues);
  const outliers = detectOutliers(numericValues);
  
  return {
    count: numericValues.length,
    min: sortedValues[0],
    max: sortedValues[sortedValues.length - 1],
    sum: numericValues.reduce((acc, v) => acc + v, 0),
    mean: mean(numericValues),
    median: median(numericValues),
    mode: mode(numericValues),
    stddev: stddev(numericValues),
    variance: variance(numericValues),
    skewness: skewness(numericValues),
    kurtosis: kurtosis(numericValues),
    p5: percentile(numericValues, 5),
    p25: percentile(numericValues, 25),
    p50: percentile(numericValues, 50),
    p75: percentile(numericValues, 75),
    p95: percentile(numericValues, 95),
    iqr: iqrValue,
    outlierCount: outliers.length,
  };
}

export function histogram(values: number[], bins = 10): { bin: string; count: number }[] {
  if (values.length === 0) return [];
  
  const min = Math.min(...values);
  const max = Math.max(...values);
  const binWidth = (max - min) / bins || 1;
  
  const histogram: Map<string, number> = new Map();
  
  for (let i = 0; i < bins; i++) {
    const binStart = min + i * binWidth;
    const binEnd = binStart + binWidth;
    const binLabel = `${binStart.toFixed(1)}-${binEnd.toFixed(1)}`;
    histogram.set(binLabel, 0);
  }
  
  for (const value of values) {
    let binIndex = Math.floor((value - min) / binWidth);
    if (binIndex >= bins) binIndex = bins - 1;
    if (binIndex < 0) binIndex = 0;
    
    const binStart = min + binIndex * binWidth;
    const binEnd = binStart + binWidth;
    const binLabel = `${binStart.toFixed(1)}-${binEnd.toFixed(1)}`;
    histogram.set(binLabel, (histogram.get(binLabel) || 0) + 1);
  }
  
  return [...histogram.entries()].map(([bin, count]) => ({ bin, count }));
}
