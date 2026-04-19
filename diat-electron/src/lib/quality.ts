/**
 * Data quality checking functions
 */

export interface DuplicateReport {
  hasDuplicates: boolean;
  duplicateCount: number;
  duplicatePercentage: number;
  duplicateRows: number[];
}

export interface MissingDataReport {
  column: string;
  missingCount: number;
  missingPercentage: number;
  severity: 'none' | 'low' | 'medium' | 'high' | 'critical';
}

export interface MixedTypeReport {
  column: string;
  types: string[];
  typeDistribution: Record<string, number>;
}

export interface ConstantColumn {
  column: string;
  value: unknown;
}

export interface OutlierReport {
  column: string;
  outlierCount: number;
  outlierPercentage: number;
  outlierValues: number[];
  method: 'iqr';
}

export interface SuspiciousColumn {
  column: string;
  reason: 'all_zeros' | 'all_null' | 'potential_id' | 'future_dates' | 'negative_in_positive';
}

export interface QualityReport {
  overallScore: number;
  duplicateReport: DuplicateReport;
  missingDataReport: MissingDataReport[];
  constantColumns: ConstantColumn[];
  mixedTypeColumns: MixedTypeReport[];
  outlierReports: OutlierReport[];
  suspiciousColumns: SuspiciousColumn[];
  checks: QualityCheck[];
}

export interface QualityCheck {
  name: string;
  passed: boolean;
  severity: 'info' | 'warning' | 'error';
  message: string;
  details?: string;
}

export function detectDuplicates(rows: Record<string, unknown>[]): DuplicateReport {
  const seen = new Map<string, number>();
  const duplicateIndices: number[] = [];
  
  rows.forEach((row, index) => {
    const key = JSON.stringify(row);
    if (seen.has(key)) {
      duplicateIndices.push(index);
      const count = seen.get(key)!;
      seen.set(key, count + 1);
    } else {
      seen.set(key, 1);
    }
  });
  
  const uniqueCount = seen.size;
  const duplicateCount = rows.length - uniqueCount;
  
  return {
    hasDuplicates: duplicateCount > 0,
    duplicateCount,
    duplicatePercentage: rows.length > 0 ? (duplicateCount / rows.length) * 100 : 0,
    duplicateRows: duplicateIndices,
  };
}

export function detectMissingData(
  rows: Record<string, unknown>[]
): MissingDataReport[] {
  if (rows.length === 0) return [];
  
  const columns = Object.keys(rows[0]);
  const reports: MissingDataReport[] = [];
  
  for (const column of columns) {
    let missingCount = 0;
    
    for (const row of rows) {
      const value = row[column];
      if (
        value === null ||
        value === undefined ||
        value === '' ||
        (typeof value === 'string' && value.trim() === '')
      ) {
        missingCount++;
      }
    }
    
    const missingPercentage = (missingCount / rows.length) * 100;
    let severity: MissingDataReport['severity'] = 'none';
    
    if (missingPercentage >= 50) severity = 'critical';
    else if (missingPercentage >= 25) severity = 'high';
    else if (missingPercentage >= 10) severity = 'medium';
    else if (missingPercentage > 0) severity = 'low';
    
    reports.push({
      column,
      missingCount,
      missingPercentage,
      severity,
    });
  }
  
  return reports;
}

export function detectConstantColumns(
  rows: Record<string, unknown>[]
): ConstantColumn[] {
  if (rows.length === 0) return [];
  
  const columns = Object.keys(rows[0]);
  const constantColumns: ConstantColumn[] = [];
  
  for (const column of columns) {
    const values = rows.map((row) => row[column]);
    const firstValue = values[0];
    const isConstant = values.every(
      (v) => v === firstValue || (v === null && firstValue === null)
    );
    
    if (isConstant) {
      constantColumns.push({ column, value: firstValue });
    }
  }
  
  return constantColumns;
}

export function detectMixedTypes(
  rows: Record<string, unknown>[]
): MixedTypeReport[] {
  if (rows.length === 0) return [];
  
  const columns = Object.keys(rows[0]);
  const mixedTypeColumns: MixedTypeReport[] = [];
  
  for (const column of columns) {
    const types = new Map<string, number>();
    
    for (const row of rows) {
      const value = row[column];
      if (value === null || value === undefined || value === '') {
        const type = 'null';
        types.set(type, (types.get(type) || 0) + 1);
      } else {
        const type = typeof value;
        types.set(type, (types.get(type) || 0) + 1);
      }
    }
    
    const nonNullTypes = [...types.entries()].filter(([t]) => t !== 'null');
    
    if (nonNullTypes.length > 1) {
      mixedTypeColumns.push({
        column,
        types: nonNullTypes.map(([t]) => t),
        typeDistribution: Object.fromEntries(types),
      });
    }
  }
  
  return mixedTypeColumns;
}

export function detectOutliersIQR(
  rows: Record<string, unknown>[],
  column: string
): OutlierReport {
  const values: number[] = [];
  
  for (const row of rows) {
    const value = row[column];
    if (value !== null && value !== undefined && value !== '') {
      const num = Number(value);
      if (!isNaN(num)) {
        values.push(num);
      }
    }
  }
  
  if (values.length === 0) {
    return {
      column,
      outlierCount: 0,
      outlierPercentage: 0,
      outlierValues: [],
      method: 'iqr',
    };
  }
  
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  const lowerBound = q1 - 1.5 * iqr;
  const upperBound = q3 + 1.5 * iqr;
  
  const outlierValues = values.filter((v) => v < lowerBound || v > upperBound);
  
  return {
    column,
    outlierCount: outlierValues.length,
    outlierPercentage: (outlierValues.length / values.length) * 100,
    outlierValues: outlierValues.slice(0, 100),
    method: 'iqr',
  };
}

export function detectSuspiciousColumns(
  rows: Record<string, unknown>[],
  dateColumns: string[] = []
): SuspiciousColumn[] {
  if (rows.length === 0) return [];
  
  const columns = Object.keys(rows[0]);
  const suspicious: SuspiciousColumn[] = [];
  
  for (const column of columns) {
    const values = rows.map((row) => row[column]);
    const nonNullValues = values.filter(
      (v) => v !== null && v !== undefined && v !== ''
    );
    
    if (nonNullValues.length === 0) {
      suspicious.push({ column, reason: 'all_null' });
      continue;
    }
    
    const numericValues = nonNullValues
      .map((v) => Number(v))
      .filter((v) => !isNaN(v));
    
    if (numericValues.length > 0) {
      if (numericValues.every((v) => v === 0)) {
        suspicious.push({ column, reason: 'all_zeros' });
        continue;
      }
      
      if (numericValues.every((v) => v > 0)) {
        if (numericValues.some((v) => v < 0)) {
          suspicious.push({ column, reason: 'negative_in_positive' });
          continue;
        }
      }
    }
    
    if (nonNullValues.length === values.length) {
      const uniqueRatio = new Set(nonNullValues).size / nonNullValues.length;
      if (uniqueRatio > 0.95 && nonNullValues.length > 10) {
        suspicious.push({ column, reason: 'potential_id' });
        continue;
      }
    }
    
    if (dateColumns.includes(column)) {
      const now = new Date();
      const futureDates = nonNullValues.filter((v) => {
        const date = new Date(String(v));
        return !isNaN(date.getTime()) && date > now;
      });
      
      if (futureDates.length > 0) {
        suspicious.push({ column, reason: 'future_dates' });
      }
    }
  }
  
  return suspicious;
}

export function computeQualityScore(
  duplicateReport: DuplicateReport,
  missingDataReport: MissingDataReport[],
  constantColumns: ConstantColumn[],
  mixedTypeColumns: MixedTypeReport[],
  suspiciousColumns: SuspiciousColumn[]
): number {
  let score = 100;
  
  const duplicatePenalty = Math.min(20, duplicateReport.duplicatePercentage * 0.5);
  score -= duplicatePenalty;
  
  for (const report of missingDataReport) {
    if (report.severity === 'critical') score -= 15;
    else if (report.severity === 'high') score -= 10;
    else if (report.severity === 'medium') score -= 5;
    else if (report.severity === 'low') score -= 2;
  }
  
  score -= constantColumns.length * 5;
  
  score -= mixedTypeColumns.length * 3;
  
  for (const suspicious of suspiciousColumns) {
    if (suspicious.reason === 'all_null' || suspicious.reason === 'all_zeros') {
      score -= 10;
    } else if (suspicious.reason === 'potential_id') {
      score -= 2;
    } else {
      score -= 5;
    }
  }
  
  return Math.max(0, Math.round(score));
}

export function generateQualityReport(
  rows: Record<string, unknown>[],
  dateColumns: string[] = []
): QualityReport {
  const duplicateReport = detectDuplicates(rows);
  const missingDataReport = detectMissingData(rows);
  const constantColumns = detectConstantColumns(rows);
  const mixedTypeColumns = detectMixedTypes(rows);
  
  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
  const numericColumns = columns.filter((col) => {
    const values = rows.map((r) => r[col]);
    const numericCount = values.filter((v) => !isNaN(Number(v))).length;
    return numericCount / values.length > 0.5;
  });
  
  const outlierReports = numericColumns.map((col) => detectOutliersIQR(rows, col));
  const suspiciousColumns = detectSuspiciousColumns(rows, dateColumns);
  
  const overallScore = computeQualityScore(
    duplicateReport,
    missingDataReport,
    constantColumns,
    mixedTypeColumns,
    suspiciousColumns
  );
  
  const checks: QualityCheck[] = [
    {
      name: 'Duplicate Rows',
      passed: !duplicateReport.hasDuplicates,
      severity: (duplicateReport.hasDuplicates ? 'warning' : 'info') as 'info' | 'warning' | 'error',
      message: duplicateReport.hasDuplicates
        ? `Found ${duplicateReport.duplicateCount} duplicate rows (${duplicateReport.duplicatePercentage.toFixed(1)}%)`
        : 'No duplicate rows found',
    },
    ...missingDataReport.map((report): QualityCheck => ({
      name: `Missing Data: ${report.column}`,
      passed: report.severity === 'none' || report.severity === 'low',
      severity: (report.severity === 'critical'
        ? 'error'
        : report.severity === 'high'
          ? 'warning'
          : 'info') as 'info' | 'warning' | 'error',
      message:
        report.severity === 'none'
          ? `No missing data in ${report.column}`
          : `${report.missingPercentage.toFixed(1)}% missing in ${report.column}`,
      details:
        report.missingCount > 0
          ? `${report.missingCount} of ${rows.length} values are missing`
          : undefined,
    })),
    ...constantColumns.map((col): QualityCheck => ({
      name: `Constant Column: ${col.column}`,
      passed: false,
      severity: 'warning' as const,
      message: `Column "${col.column}" has constant value: ${col.value}`,
    })),
    ...mixedTypeColumns.map((col): QualityCheck => ({
      name: `Mixed Types: ${col.column}`,
      passed: false,
      severity: 'warning' as const,
      message: `Column "${col.column}" contains multiple data types: ${col.types.join(', ')}`,
    })),
    ...suspiciousColumns.map((col): QualityCheck => ({
      name: `Suspicious: ${col.column}`,
      passed: false,
      severity: 'warning' as const,
      message: `Column "${col.column}" is suspicious: ${col.reason.replace(/_/g, ' ')}`,
    })),
  ];
  
  return {
    overallScore,
    duplicateReport,
    missingDataReport,
    constantColumns,
    mixedTypeColumns,
    outlierReports,
    suspiciousColumns,
    checks,
  };
}
