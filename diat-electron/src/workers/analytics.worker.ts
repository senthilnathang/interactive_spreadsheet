const pearsonCorrelation = (x: number[], y: number[]): number => {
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
};

self.onmessage = (e: MessageEvent) => {
  const { data } = e.data;
  
  if (e.data.type === 'correlation') {
    const columns = Object.keys(data);
    const n = columns.length;
    const matrix: number[][] = Array(n).fill(null).map(() => Array(n).fill(0));
    
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (i === j) {
          matrix[i][j] = 1;
        } else if (j > i) {
          const col1Data = data[columns[i]].filter((v: number) => !isNaN(v));
          const col2Data = data[columns[j]].filter((v: number) => !isNaN(v));
          const minLen = Math.min(col1Data.length, col2Data.length);
          const corr = pearsonCorrelation(col1Data.slice(0, minLen), col2Data.slice(0, minLen));
          matrix[i][j] = corr;
          matrix[j][i] = corr;
        }
      }
      
      if (i % 10 === 0) {
        self.postMessage({ type: 'progress', progress: (i / n) * 100 });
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

    self.postMessage({
      type: 'correlation-result',
      result: { columns, matrix, strongCorrelations, moderateCorrelations },
    });
  }
  
  if (e.data.type === 'stats') {
    const values = e.data.values as number[];
    
    if (values.length === 0) {
      self.postMessage({ type: 'stats-result', result: null });
      return;
    }

    const sorted = [...values].sort((a, b) => a - b);
    const n = sorted.length;
    const sum = values.reduce((a, b) => a + b, 0);
    const mean = sum / n;
    const median = n % 2 === 0 
      ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2 
      : sorted[Math.floor(n / 2)];
    
    const variance = values.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / n;
    const stddev = Math.sqrt(variance);
    
    const p5 = sorted[Math.floor(n * 0.05)];
    const p25 = sorted[Math.floor(n * 0.25)];
    const p75 = sorted[Math.floor(n * 0.75)];
    const p95 = sorted[Math.floor(n * 0.95)];
    
    self.postMessage({
      type: 'stats-result',
      result: { mean, median, stddev, variance, p5, p25, p75, p95, min: sorted[0], max: sorted[n - 1] },
    });
  }
};

export {};
