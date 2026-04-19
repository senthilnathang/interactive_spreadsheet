export interface SummaryStats {
  totalRows: number;
  totalColumns: number;
  numericColumnsCount: number;
  textColumnsCount: number;
  dateColumnsCount: number;
  booleanColumnsCount: number;
  totalNullValues: number;
  nullPercentage: number;
  totalUniqueValues: number;
  estimatedMemoryMB: number;
  duplicateRowCount: number;
  columnTypes: {
    numeric: number;
    text: number;
    date: number;
    boolean: number;
    mixed: number;
    empty: number;
  };
}

export interface NumericStats {
  count: number;
  nullCount: number;
  uniqueCount: number;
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

export interface TextStats {
  count: number;
  nullCount: number;
  uniqueCount: number;
  uniquePercentage: number;
  avgStringLength: number;
  minStringLength: number;
  maxStringLength: number;
  topValues?: { value: string; count: number; percentage: number }[];
  emptyStringCount?: number;
}

export interface DateStats {
  count: number;
  nullCount: number;
  uniqueCount: number;
  minDate: Date | null;
  maxDate: Date | null;
  dateRangeDays: number;
  yearDistribution: Record<string, number>;
  monthDistribution: Record<string, number>;
  dayOfWeekDistribution: Record<string, number>;
  gapCount: number;
}

export type ColumnStats = {
  column: string;
  type: 'numeric';
} & NumericStats & { histogram: { bin: string; count: number }[] } |
{
  column: string;
  type: 'text';
} & TextStats |
{
  column: string;
  type: 'date';
} & DateStats;

export interface QualityCheck {
  name: string;
  passed: boolean;
  severity: 'info' | 'warning' | 'error';
  message: string;
  details?: string;
}

export interface QualityReport {
  overallScore: number;
  duplicateReport: {
    hasDuplicates: boolean;
    duplicateCount: number;
    duplicatePercentage: number;
    duplicateRows: number[];
  };
  missingDataReport: {
    column: string;
    missingCount: number;
    missingPercentage: number;
    severity: 'none' | 'low' | 'medium' | 'high' | 'critical';
  }[];
  constantColumns: {
    column: string;
    value: unknown;
  }[];
  mixedTypeColumns: {
    column: string;
    types: string[];
    typeDistribution: Record<string, number>;
  }[];
  outlierReports: {
    column: string;
    outlierCount: number;
    outlierPercentage: number;
    outlierValues: number[];
    method: 'iqr';
  }[];
  suspiciousColumns: {
    column: string;
    reason: 'all_zeros' | 'all_null' | 'potential_id' | 'future_dates' | 'negative_in_positive';
  }[];
  checks: QualityCheck[];
}

export interface CorrelationPair {
  col1: string;
  col2: string;
  correlation: number;
  strength: 'strong' | 'moderate' | 'weak';
}

export interface CorrelationMatrix {
  columns: string[];
  matrix: number[][];
  maxCorrelation: number;
  minCorrelation: number;
  strongCorrelations: CorrelationPair[];
  moderateCorrelations: CorrelationPair[];
}
