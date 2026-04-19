export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function variance(values: number[], sample = true): number {
  if (values.length === 0) return 0;
  const avg = mean(values);
  const squaredDiffs = values.map(v => Math.pow(v - avg, 2));
  const divisor = sample ? values.length - 1 : values.length;
  return squaredDiffs.reduce((a, b) => a + b, 0) / divisor;
}

export function stddev(values: number[], sample = true): number {
  return Math.sqrt(variance(values, sample));
}

export function covariance(x: number[], y: number[], sample = true): number {
  if (x.length !== y.length || x.length === 0) return 0;
  const avgX = mean(x);
  const avgY = mean(y);
  const n = sample ? x.length - 1 : x.length;
  let sum = 0;
  for (let i = 0; i < x.length; i++) {
    sum += (x[i] - avgX) * (y[i] - avgY);
  }
  return sum / n;
}

export function correlation(x: number[], y: number[]): number {
  const stdX = stddev(x);
  const stdY = stddev(y);
  if (stdX === 0 || stdY === 0) return 0;
  return covariance(x, y) / (stdX * stdY);
}

function tDistributionCDF(t: number, df: number): number {
  const x = df / (df + t * t);
  return 1 - 0.5 * incompleteBeta(df / 2, 0.5, x);
}

function incompleteBeta(a: number, b: number, x: number): number {
  if (x === 0) return 0;
  if (x === 1) return 1;
  
  const bt = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) +
    a * Math.log(x) + b * Math.log(1 - x)
  );
  
  let sum = 1;
  let term = 1;
  for (let n = 1; n <= 200; n++) {
    term *= (n - b) * x / n;
    sum += term / (a + n);
    if (Math.abs(term) < 1e-10) break;
  }
  
  return bt * sum / a;
}

function logGamma(x: number): number {
  const c = [
    76.18009172947146, -86.50532032941677, 24.01409824083091,
    -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5
  ];
  
  let y = x;
  let tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  
  for (let j = 0; j < 6; j++) {
    ser += c[j] / ++y;
  }
  
  return -tmp + Math.log(2.5066282746310005 * ser / x);
}

export interface TTestResult {
  statistic: number;
  pValue: number;
  degreesOfFreedom: number;
  significant: boolean;
  interpretation: string;
}

export function tTest(sample1: number[], sample2: number[], alpha = 0.05): TTestResult {
  const n1 = sample1.length;
  const n2 = sample2.length;
  const avg1 = mean(sample1);
  const avg2 = mean(sample2);
  const var1 = variance(sample1);
  const var2 = variance(sample2);
  
  const se = Math.sqrt(var1 / n1 + var2 / n2);
  if (se === 0) {
    return { statistic: 0, pValue: 1, degreesOfFreedom: n1 + n2 - 2, significant: false, interpretation: 'No difference (identical samples)' };
  }
  
  const t = (avg1 - avg2) / se;
  
  const dfNum = Math.pow(var1 / n1 + var2 / n2, 2);
  const dfDenom = Math.pow(var1 / n1, 2) / (n1 - 1) + Math.pow(var2 / n2, 2) / (n2 - 1);
  const df = Math.floor(dfNum / dfDenom);
  
  const pValue = 2 * (1 - tDistributionCDF(Math.abs(t), df));
  const significant = pValue < alpha;
  
  let interpretation = significant
    ? `Significant difference between groups (p = ${pValue.toFixed(4)})`
    : `No significant difference (p = ${pValue.toFixed(4)})`;
  
  return { statistic: t, pValue, degreesOfFreedom: df, significant, interpretation };
}

export interface AnovaResult {
  fStatistic: number;
  pValue: number;
  degreesOfFreedomBetween: number;
  degreesOfFreedomWithin: number;
  significant: boolean;
  interpretation: string;
  groupMeans: { group: string; mean: number; n: number }[];
}

export function anova(groups: { name: string; values: number[] }[], alpha = 0.05): AnovaResult {
  const allValues = groups.flatMap(g => g.values);
  const grandMean = mean(allValues);
  
  const k = groups.length;
  const n = allValues.length;
  
  let ssBetween = 0;
  let ssWithin = 0;
  const groupMeans: { group: string; mean: number; n: number }[] = [];
  
  for (const group of groups) {
    const groupMean = mean(group.values);
    groupMeans.push({ group: group.name, mean: groupMean, n: group.values.length });
    ssBetween += group.values.length * Math.pow(groupMean - grandMean, 2);
    
    for (const val of group.values) {
      ssWithin += Math.pow(val - groupMean, 2);
    }
  }
  
  const dfBetween = k - 1;
  const dfWithin = n - k;
  const msBetween = ssBetween / dfBetween;
  const msWithin = ssWithin / dfWithin;
  
  const fStatistic = msWithin === 0 ? 0 : msBetween / msWithin;
  
  const pValue = fDistributionCDF(fStatistic, dfBetween, dfWithin);
  const significant = pValue < alpha;
  
  let interpretation = significant
    ? `Significant differences between groups (F = ${fStatistic.toFixed(2)}, p = ${pValue.toFixed(4)})`
    : `No significant differences between groups (F = ${fStatistic.toFixed(2)}, p = ${pValue.toFixed(4)})`;
  
  return { fStatistic, pValue, degreesOfFreedomBetween: dfBetween, degreesOfFreedomWithin: dfWithin, significant, interpretation, groupMeans };
}

function fDistributionCDF(f: number, df1: number, df2: number): number {
  if (f <= 0) return 0;
  const x = df1 * f / (df1 * f + df2);
  return incompleteBeta(df1 / 2, df2 / 2, x);
}

export interface ChiSquareResult {
  statistic: number;
  pValue: number;
  degreesOfFreedom: number;
  significant: boolean;
  interpretation: string;
  contingencyTable: number[][];
}

export function chiSquareTest(observed: number[][], alpha = 0.05): ChiSquareResult {
  const rows = observed.length;
  const cols = observed[0].length;
  
  const rowTotals = observed.map(row => row.reduce((a, b) => a + b, 0));
  const colTotals: number[] = [];
  for (let j = 0; j < cols; j++) {
    let sum = 0;
    for (let i = 0; i < rows; i++) {
      sum += observed[i][j];
    }
    colTotals.push(sum);
  }
  const total = rowTotals.reduce((a, b) => a + b, 0);
  
  let chiSquare = 0;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const expected = (rowTotals[i] * colTotals[j]) / total;
      if (expected > 0) {
        chiSquare += Math.pow(observed[i][j] - expected, 2) / expected;
      }
    }
  }
  
  const df = (rows - 1) * (cols - 1);
  const pValue = 1 - chiSquareCDF(chiSquare, df);
  const significant = pValue < alpha;
  
  let interpretation = significant
    ? `Significant association between variables (χ² = ${chiSquare.toFixed(2)}, p = ${pValue.toFixed(4)})`
    : `No significant association (χ² = ${chiSquare.toFixed(2)}, p = ${pValue.toFixed(4)})`;
  
  return { statistic: chiSquare, pValue, degreesOfFreedom: df, significant, interpretation, contingencyTable: observed };
}

function chiSquareCDF(x: number, df: number): number {
  if (x <= 0) return 0;
  return incompleteGamma(df / 2, x / 2);
}

function incompleteGamma(a: number, x: number): number {
  if (x < 0 || a <= 0) return 0;
  if (x === 0) return 0;
  
  if (x < a + 1) {
    let sum = 1;
    let term = 1;
    for (let n = 1; n <= 200; n++) {
      term *= x / (a + n);
      sum += term;
      if (Math.abs(term) < 1e-10) break;
    }
    return sum * Math.pow(x, a) * Math.exp(-x) / a;
  }
  
  let b = x + 1 - a;
  let c = 1 / 1e-30;
  let d = 1 / b;
  let h = d;
  
  for (let i = 1; i <= 200; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = b + an / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-10) break;
  }
  
  return 1 - Math.pow(x, a) * Math.exp(-x) * h;
}

export interface CorrelationTestResult {
  correlation: number;
  pValue: number;
  significant: boolean;
  interpretation: string;
  confidenceInterval: [number, number];
}

export function correlationTest(x: number[], y: number[], alpha = 0.05): CorrelationTestResult {
  const n = x.length;
  const r = correlation(x, y);
  
  if (n < 3) {
    return { correlation: r, pValue: 1, significant: false, interpretation: 'Insufficient data', confidenceInterval: [-1, 1] };
  }
  
  const t = r * Math.sqrt((n - 2) / (1 - r * r));
  const pValue = 2 * (1 - tDistributionCDF(Math.abs(t), n - 2));
  
  const z = 0.5 * Math.log((1 + r) / (1 - r));
  const se = 1 / Math.sqrt(n - 3);
  const zAlpha = 1.96;
  const zLower = z - zAlpha * se;
  const zUpper = z + zAlpha * se;
  const rLower = (Math.exp(2 * zLower) - 1) / (Math.exp(2 * zLower) + 1);
  const rUpper = (Math.exp(2 * zUpper) - 1) / (Math.exp(2 * zUpper) + 1);
  
  const significant = pValue < alpha;
  const strength = Math.abs(r) < 0.3 ? 'weak' : Math.abs(r) < 0.7 ? 'moderate' : 'strong';
  const direction = r >= 0 ? 'positive' : 'negative';
  
  let interpretation = significant
    ? `${strength} ${direction} correlation (r = ${r.toFixed(3)}, p = ${pValue.toFixed(4)})`
    : `No significant correlation (r = ${r.toFixed(3)}, p = ${pValue.toFixed(4)})`;
  
  return {
    correlation: r,
    pValue,
    significant,
    interpretation,
    confidenceInterval: [rLower, rUpper]
  };
}

export function confidenceInterval(values: number[], confidence = 0.95): [number, number] {
  const avg = mean(values);
  const se = stddev(values) / Math.sqrt(values.length);
  const df = values.length - 1;
  const t = tValue(confidence, df);
  return [avg - t * se, avg + t * se];
}

function tValue(confidence: number, df: number): number {
  const tTable: Record<number, number> = {
    1: 12.706, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571,
    10: 2.228, 15: 2.131, 20: 2.086, 30: 2.042, 40: 2.021,
    60: 2.000, 120: 1.980, Infinity: 1.96
  };
  
  for (const [dof, t] of Object.entries(tTable)) {
    if (df <= parseInt(dof)) return t;
  }
  return 1.96;
}

export function normalityTest(values: number[]): { statistic: number; pValue: number; normal: boolean } {
  const n = values.length;
  if (n < 3) return { statistic: 0, pValue: 1, normal: true };
  
  const sorted = [...values].sort((a, b) => a - b);
  const avg = mean(values);
  const s = stddev(values);
  
  const { W, a } = shapiroWilkW(sorted, n);
  
  let mu = 0;
  let sigma = 0;
  for (let i = 0; i < n; i++) {
    mu += a[i] * sorted[i];
    sigma += a[i] * a[i];
  }
  mu = mu / Math.sqrt(sigma);
  
  const statistic = W;
  const pValue = 1 - shapiroWilkP(statistic, n);
  const normal = pValue > 0.05;
  
  return { statistic, pValue, normal };
}

function shapiroWilkW(sorted: number[], n: number): { W: number; a: number[] } {
  const a: number[] = [];
  const coefficients: Record<number, number[]> = {
    3: [0.7071],
    4: [0.6872, 0.1677],
    5: [0.6646, 0.2413, 0.0587],
    6: [0.6431, 0.2806, 0.0878, 0.0258],
    7: [0.6233, 0.3031, 0.1181, 0.0489, 0.0168],
    8: [0.6052, 0.3164, 0.1421, 0.0696, 0.0308, 0.0110],
    9: [0.5888, 0.3244, 0.1614, 0.0872, 0.0468, 0.0216, 0.0079],
    10: [0.5739, 0.3291, 0.1772, 0.1027, 0.0620, 0.0359, 0.0167, 0.0060],
  };
  
  for (let i = 0; i < Math.floor(n / 2); i++) {
    a.push(coefficients[n]?.[i] || 0.5);
  }
  
  let sum = 0;
  for (let i = 0; i < Math.floor(n / 2); i++) {
    sum += a[i] * (sorted[n - 1 - i] - sorted[i]);
  }
  
  const m = sorted.reduce((acc, v) => acc + (v - mean(sorted)) ** 2, 0);
  const W = m === 0 ? 1 : (sum * sum) / m;
  
  return { W, a };
}

function shapiroWilkP(W: number, n: number): number {
  if (W >= 1) return 1;
  if (W <= 0) return 0;
  
  const c = {
    4: { gamma: -0.0209, delta: 0.0464, alpha: 0.1659, beta: 0.1898 },
    5: { gamma: -0.0578, delta: 0.0533, alpha: 0.1486, beta: 0.2230 },
    6: { gamma: -0.0659, delta: 0.0561, alpha: 0.1393, beta: 0.2414 },
    7: { gamma: -0.0620, delta: 0.0554, alpha: 0.1329, beta: 0.2490 },
    8: { gamma: -0.0600, delta: 0.0524, alpha: 0.1266, beta: 0.2487 },
    9: { gamma: -0.0555, delta: 0.0488, alpha: 0.1207, beta: 0.2433 },
    10: { gamma: -0.0510, delta: 0.0453, alpha: 0.1152, beta: 0.2348 },
  };
  
  const params = c[n as keyof typeof c] || { gamma: -0.05, delta: 0.05, alpha: 0.12, beta: 0.24 };
  const mu = -Math.log(n - params.gamma);
  const sigma = Math.exp(params.delta) * Math.pow(n, params.alpha) * Math.pow(n - params.beta, params.beta);
  
  return 1 - normalCDF((Math.log((1 - W) / W) - mu) / sigma);
}

function normalCDF(x: number): number {
  return 0.5 * (1 + erf(x / Math.sqrt(2)));
}

function erf(x: number): number {
  const a1 =  0.254829592;
  const a2 = -0.284496736;
  const a3 =  1.421413741;
  const a4 = -1.453152027;
  const a5 =  1.061405429;
  const p  =  0.3275911;
  
  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x);
  
  const t = 1.0 / (1.0 + p * x);
  const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  
  return sign * y;
}

export function percentile(values: number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const index = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index - lower;
  
  if (upper >= sorted.length) return sorted[sorted.length - 1];
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

export function quartiles(values: number[]): { q1: number; q2: number; q3: number; iqr: number } {
  return {
    q1: percentile(values, 25),
    q2: percentile(values, 50),
    q3: percentile(values, 75),
    iqr: percentile(values, 75) - percentile(values, 25)
  };
}

export function zScore(value: number, mean: number, stddev: number): number {
  if (stddev === 0) return 0;
  return (value - mean) / stddev;
}

export function modifiedZScore(value: number, median: number, mad: number): number {
  if (mad === 0) return 0;
  return 0.6745 * (value - median) / mad;
}

export function detectOutliersIQR(values: number[]): { lower: number; upper: number; outliers: number[] } {
  const { q1, q3, iqr } = quartiles(values);
  const lower = q1 - 1.5 * iqr;
  const upper = q3 + 1.5 * iqr;
  const outliers = values.filter(v => v < lower || v > upper);
  return { lower, upper, outliers };
}

export function detectOutliersZScore(values: number[], threshold = 3): { outliers: { value: number; zScore: number }[] } {
  const avg = mean(values);
  const std = stddev(values);
  const outliers = values
    .map(v => ({ value: v, zScore: zScore(v, avg, std) }))
    .filter(v => Math.abs(v.zScore) > threshold);
  return { outliers };
}
