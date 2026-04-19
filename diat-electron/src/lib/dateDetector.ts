/**
 * Date column detection and analysis functions
 */

export interface DateAnalysis {
  column: string;
  isDateColumn: boolean;
  confidence: number;
  minDate: Date | null;
  maxDate: Date | null;
  dateRangeDays: number;
  parsedDates: Date[];
  format: string | null;
  yearDistribution: Record<string, number>;
  monthDistribution: Record<string, number>;
  dayOfWeekDistribution: Record<string, number>;
  gapCount: number;
  gapDays: number[];
}

export interface GroupedCount {
  label: string;
  count: number;
  percentage: number;
}

const DATE_PATTERNS = [
  /^\d{4}-\d{2}-\d{2}$/,
  /^\d{2}\/\d{2}\/\d{4}$/,
  /^\d{2}-\d{2}-\d{4}$/,
  /^\d{1,2}\/\d{1,2}\/\d{2,4}$/,
  /^\d{4}\/\d{2}\/\d{2}$/,
  /^\d{4}\.\d{2}\.\d{2}$/,
  /^[A-Za-z]{3}\s+\d{1,2},?\s+\d{4}$/,
  /^\d{1,2}\s+[A-Za-z]{3}\s+\d{4}$/,
  /^[A-Za-z]{3}\s+\d{1,2}\s+[A-Za-z]{3}\s+\d{4}$/,
];

function parseDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : value;
  }
  
  const strValue = String(value).trim();
  
  if (!strValue) return null;
  
  const parsed = new Date(strValue);
  if (!isNaN(parsed.getTime())) {
    return parsed;
  }
  
  const isoMatch = strValue.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    if (!isNaN(date.getTime())) {
      return date;
    }
  }
  
  const usMatch = strValue.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (usMatch) {
    const [, month, day, year] = usMatch;
    const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    if (!isNaN(date.getTime())) {
      return date;
    }
  }
  
  return null;
}

function matchesDatePattern(value: unknown): boolean {
  if (value === null || value === undefined || value === '') {
    return false;
  }
  
  const strValue = String(value).trim();
  
  for (const pattern of DATE_PATTERNS) {
    if (pattern.test(strValue)) {
      return true;
    }
  }
  
  const parsed = new Date(strValue);
  if (!isNaN(parsed.getTime())) {
    const year = parsed.getFullYear();
    if (year >= 1900 && year <= 2100) {
      return true;
    }
  }
  
  return false;
}

export function isLikelyDateColumn(values: unknown[]): { isDate: boolean; confidence: number } {
  const nonNullValues = values.filter(
    (v) => v !== null && v !== undefined && v !== ''
  );
  
  if (nonNullValues.length === 0) {
    return { isDate: false, confidence: 0 };
  }
  
  let patternMatches = 0;
  let parseSuccess = 0;
  
  for (const value of nonNullValues) {
    if (matchesDatePattern(value)) {
      patternMatches++;
    }
    
    if (parseDate(value) !== null) {
      parseSuccess++;
    }
  }
  
  const patternRatio = patternMatches / nonNullValues.length;
  const parseRatio = parseSuccess / nonNullValues.length;
  const confidence = (patternRatio + parseRatio) / 2;
  
  const dateColumnNames = [
    'date', 'dates', 'datetime', 'time', 'timestamp', 'created', 'updated',
    'modified', 'added', 'deleted', 'start_date', 'end_date', 'birth',
    'birthday', 'hire', 'fired', 'due', 'deadline', 'schedule', 'event',
  ];
  
  const columnHeader = nonNullValues[0];
  if (typeof columnHeader === 'string') {
    const lowerHeader = columnHeader.toLowerCase();
    if (dateColumnNames.some((name) => lowerHeader.includes(name))) {
      return { isDate: true, confidence: Math.min(1, confidence + 0.2) };
    }
  }
  
  return {
    isDate: confidence >= 0.6,
    confidence,
  };
}

export function parseDateColumn(values: unknown[]): Date[] {
  return values.map((v) => parseDate(v)).filter((d): d is Date => d !== null);
}

export function groupByPeriod(
  dates: Date[],
  period: 'year' | 'month' | 'dayOfWeek'
): GroupedCount[] {
  if (dates.length === 0) return [];
  
  const counts: Map<string, number> = new Map();
  
  for (const date of dates) {
    let key: string;
    
    switch (period) {
      case 'year':
        key = date.getFullYear().toString();
        break;
      case 'month':
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        break;
      case 'dayOfWeek':
        key = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];
        break;
    }
    
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  
  const total = dates.length;
  
  return [...counts.entries()]
    .map(([label, count]) => ({
      label,
      count,
      percentage: (count / total) * 100,
    }))
    .sort((a, b) => {
      if (period === 'month') {
        return a.label.localeCompare(b.label);
      }
      if (period === 'year') {
        return parseInt(a.label) - parseInt(b.label);
      }
      const order = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      return order.indexOf(a.label) - order.indexOf(b.label);
    });
}

export function detectDateGaps(dates: Date[], thresholdDays = 30): { gaps: { start: Date; end: Date; days: number }[] } {
  if (dates.length < 2) {
    return { gaps: [] };
  }
  
  const sortedDates = [...dates].sort((a, b) => a.getTime() - b.getTime());
  const gaps: { start: Date; end: Date; days: number }[] = [];
  
  for (let i = 0; i < sortedDates.length - 1; i++) {
    const current = sortedDates[i];
    const next = sortedDates[i + 1];
    const diffDays = Math.round((next.getTime() - current.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays > thresholdDays) {
      gaps.push({
        start: current,
        end: next,
        days: diffDays,
      });
    }
  }
  
  return { gaps };
}

export function analyzeDateColumn(values: unknown[]): DateAnalysis {
  const nonNullValues = values.filter(
    (v) => v !== null && v !== undefined && v !== ''
  );
  
  const { isDate, confidence } = isLikelyDateColumn(values);
  const parsedDates = parseDateColumn(values);
  
  if (!isDate || parsedDates.length === 0) {
    return {
      column: '',
      isDateColumn: false,
      confidence: 0,
      minDate: null,
      maxDate: null,
      dateRangeDays: 0,
      parsedDates: [],
      format: null,
      yearDistribution: {},
      monthDistribution: {},
      dayOfWeekDistribution: {},
      gapCount: 0,
      gapDays: [],
    };
  }
  
  const sortedDates = [...parsedDates].sort((a, b) => a.getTime() - b.getTime());
  const minDate = sortedDates[0];
  const maxDate = sortedDates[sortedDates.length - 1];
  const dateRangeDays = Math.round(
    (maxDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24)
  );
  
  const yearCounts: Map<string, number> = new Map();
  const monthCounts: Map<string, number> = new Map();
  const dayCounts: Map<string, number> = new Map();
  
  for (const date of parsedDates) {
    const year = date.getFullYear().toString();
    const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];
    
    yearCounts.set(year, (yearCounts.get(year) || 0) + 1);
    monthCounts.set(month, (monthCounts.get(month) || 0) + 1);
    dayCounts.set(day, (dayCounts.get(day) || 0) + 1);
  }
  
  const { gaps } = detectDateGaps(parsedDates);
  
  return {
    column: '',
    isDateColumn: true,
    confidence,
    minDate,
    maxDate,
    dateRangeDays,
    parsedDates,
    format: null,
    yearDistribution: Object.fromEntries(yearCounts),
    monthDistribution: Object.fromEntries(monthCounts),
    dayOfWeekDistribution: Object.fromEntries(dayCounts),
    gapCount: gaps.length,
    gapDays: gaps.map((g) => g.days),
  };
}
