import * as XLSX from 'xlsx';
import type { SummaryStats, QualityReport, CorrelationMatrix } from '@/types/analytics.types';
import type { ParsedFile } from '@/types/file.types';

export interface ExportOptions {
  fileName: string;
  includeSummary?: boolean;
  includeColumnStats?: boolean;
  includeQualityReport?: boolean;
  includeCorrelations?: boolean;
}

function generateTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_\-]/g, '_');
}

export function exportToCSV(data: Record<string, unknown>[], fileName: string): string {
  if (data.length === 0) return '';
  
  const headers = Object.keys(data[0]);
  const rows = data.map((row) =>
    headers.map((h) => {
      const val = row[h];
      if (val === null || val === undefined) return '';
      const str = String(val);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    }).join(',')
  );
  
  return [headers.join(','), ...rows].join('\n');
}

export function exportToJSON(data: unknown, fileName: string): string {
  return JSON.stringify(data, null, 2);
}

export function exportSummaryToCSV(stats: SummaryStats): string {
  const rows = [
    'Metric,Value',
    `Total Rows,${stats.totalRows}`,
    `Total Columns,${stats.totalColumns}`,
    `Numeric Columns,${stats.numericColumnsCount}`,
    `Text Columns,${stats.textColumnsCount}`,
    `Date Columns,${stats.dateColumnsCount}`,
    `Boolean Columns,${stats.booleanColumnsCount}`,
    `Total Null Values,${stats.totalNullValues}`,
    `Null Percentage,${stats.nullPercentage.toFixed(2)}%`,
    `Total Unique Values,${stats.totalUniqueValues}`,
    `Estimated Memory (MB),${stats.estimatedMemoryMB.toFixed(2)}`,
    `Duplicate Rows,${stats.duplicateRowCount}`,
  ];
  
  return rows.join('\n');
}

export function exportQualityToCSV(report: QualityReport): string {
  const rows = ['Check,Status,Severity,Message'];
  
  for (const check of report.checks) {
    rows.push(
      `"${check.name}",${check.passed ? 'PASS' : 'FAIL'},${check.severity},"${check.message}"`
    );
  }
  
  return rows.join('\n');
}

export function exportCorrelationToCSV(matrix: CorrelationMatrix): string {
  const header = ['', ...matrix.columns].join(',');
  const rows = matrix.matrix.map((row, i) =>
    [matrix.columns[i], ...row.map((v) => v.toFixed(4))].join(',')
  );
  
  return [header, ...rows].join('\n');
}

export async function exportToExcel(
  parsedFile: ParsedFile,
  summaryStats: SummaryStats | null,
  qualityReport: QualityReport | null,
  correlationMatrix: CorrelationMatrix | null,
  options: ExportOptions
): Promise<Uint8Array> {
  const wb = XLSX.utils.book_new();
  
  if (options.includeSummary !== false && summaryStats) {
    const summaryData = [
      ['Metric', 'Value'],
      ['Total Rows', summaryStats.totalRows],
      ['Total Columns', summaryStats.totalColumns],
      ['Numeric Columns', summaryStats.numericColumnsCount],
      ['Text Columns', summaryStats.textColumnsCount],
      ['Date Columns', summaryStats.dateColumnsCount],
      ['Boolean Columns', summaryStats.booleanColumnsCount],
      ['Total Null Values', summaryStats.totalNullValues],
      ['Null Percentage', `${summaryStats.nullPercentage.toFixed(2)}%`],
      ['Total Unique Values', summaryStats.totalUniqueValues],
      ['Estimated Memory (MB)', summaryStats.estimatedMemoryMB.toFixed(2)],
      ['Duplicate Rows', summaryStats.duplicateRowCount],
    ];
    const ws = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, ws, 'Summary');
  }
  
  if (options.includeQualityReport !== false && qualityReport) {
    const qualityData = qualityReport.checks.map((check) => [
      check.name,
      check.passed ? 'PASS' : 'FAIL',
      check.severity,
      check.message,
    ]);
    const ws = XLSX.utils.aoa_to_sheet([['Check', 'Status', 'Severity', 'Message'], ...qualityData]);
    XLSX.utils.book_append_sheet(wb, ws, 'Quality Report');
  }
  
  if (options.includeCorrelations !== false && correlationMatrix) {
    const corrHeader = ['', ...correlationMatrix.columns];
    const corrData = correlationMatrix.matrix.map((row, i) => [
      correlationMatrix.columns[i],
      ...row.map((v) => v.toFixed(4)),
    ]);
    const ws = XLSX.utils.aoa_to_sheet([corrHeader, ...corrData]);
    XLSX.utils.book_append_sheet(wb, ws, 'Correlations');
  }
  
  if (parsedFile.sheets.length > 0) {
    for (const sheet of parsedFile.sheets) {
      const headers = Object.keys(sheet.data[0] || {});
      const rows = sheet.data.map((row) =>
        headers.map((h) => (row[h] !== undefined ? String(row[h]) : ''))
      );
      const ws = XLSX.utils.aoa_to_sheet([[...headers], ...rows]);
      XLSX.utils.book_append_sheet(wb, ws, sheet.name.slice(0, 31));
    }
  }
  
  const timestamp = generateTimestamp();
  const safeName = sanitizeFileName(options.fileName || 'export');
  const fileName = `DIAT_${safeName}_${timestamp}.xlsx`;
  
  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return new Uint8Array(wbout);
}

export function getExportFileName(baseName: string, extension: string): string {
  const timestamp = generateTimestamp();
  const safeName = sanitizeFileName(baseName);
  return `DIAT_${safeName}_${timestamp}.${extension}`;
}
