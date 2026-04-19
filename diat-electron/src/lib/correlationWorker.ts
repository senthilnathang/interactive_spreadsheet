export interface CorrelationResult {
  columns: string[];
  matrix: number[][];
  strongCorrelations: { col1: string; col2: string; correlation: number }[];
  moderateCorrelations: { col1: string; col2: string; correlation: number }[];
}

function pearsonCorrelation(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length);
  if (n === 0) return 0;

  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;
  
  for (let i = 0; i < n; i++) {
    sumX += x[i];
    sumY += y[i];
    sumXY += x[i] * y[i];
    sumX2 += x[i] * x[i];
    sumY2 += y[i] * y[i];
  }

  const numerator = n * sumXY - sumX * sumY;
  const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
  
  if (denominator === 0) return 0;
  return numerator / denominator;
}

export function calculateCorrelationMatrix(data: Record<string, number[]>): CorrelationResult {
  const columns = Object.keys(data);
  const n = columns.length;
  const matrix: number[][] = Array(n).fill(null).map(() => Array(n).fill(0));
  
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) {
        matrix[i][j] = 1;
      } else if (j > i) {
        const corr = pearsonCorrelation(data[columns[i]], data[columns[j]]);
        matrix[i][j] = corr;
        matrix[j][i] = corr;
      }
    }
  }

  const strongCorrelations: { col1: string; col2: string; correlation: number }[] = [];
  const moderateCorrelations: { col1: string; col2: string; correlation: number }[] = [];

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const corr = Math.abs(matrix[i][j]);
      if (corr >= 0.8) {
        strongCorrelations.push({ col1: columns[i], col2: columns[j], correlation: matrix[i][j] });
      } else if (corr >= 0.5) {
        moderateCorrelations.push({ col1: columns[i], col2: columns[j], correlation: matrix[i][j] });
      }
    }
  }

  strongCorrelations.sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation));
  moderateCorrelations.sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation));

  return { columns, matrix, strongCorrelations, moderateCorrelations };
}
