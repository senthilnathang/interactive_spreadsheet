import { useMemo } from 'react';
import { useFileStore } from '@/store/fileStore';
import { useDataModel } from '@/context/DataModelContext';
import { computeNumericStats, histogram } from '@/lib/stats';
import { generateQualityReport } from '@/lib/quality';
import { buildCorrelationMatrix } from '@/lib/correlations';
import { analyzeDateColumn, groupByPeriod, isLikelyDateColumn } from '@/lib/dateDetector';
import { detectColumnType } from '@/lib/parser';
import type { SummaryStats, ColumnStats, QualityReport, CorrelationMatrix } from '@/types/analytics.types';

export function useAnalytics() {
  const { currentFile, selectedSheet } = useFileStore();
  const { dataModel } = useDataModel();

  const selectedSheetData = useMemo(() => {
    if (!currentFile) return null;
    return currentFile.sheets.find((s) => s.name === selectedSheet) || currentFile.sheets[0];
  }, [currentFile, selectedSheet]);

  const rows = useMemo(() => {
    if (dataModel && dataModel.data.length > 0) {
      return dataModel.data;
    }
    return selectedSheetData?.data || [];
  }, [selectedSheetData, dataModel]);

  const columns = useMemo(() => {
    if (rows.length === 0) return [];
    return Object.keys(rows[0]);
  }, [rows]);

  const columnTypes = useMemo(() => {
    const types: Record<string, 'numeric' | 'text' | 'date' | 'boolean' | 'mixed' | 'empty'> = {};
    
    for (const col of columns) {
      const values = rows.map((r) => r[col]);
      types[col] = detectColumnType(values);
    }
    
    return types;
  }, [columns, rows]);

  const numericColumns = useMemo(() => {
    return columns.filter((col) => columnTypes[col] === 'numeric');
  }, [columns, columnTypes]);

  const dateColumns = useMemo(() => {
    return columns.filter((col) => {
      const values = rows.map((r) => r[col]);
      const { isDate } = isLikelyDateColumn(values);
      return isDate || columnTypes[col] === 'date';
    });
  }, [columns, rows, columnTypes]);

  const summaryStats = useMemo((): SummaryStats | null => {
    if (rows.length === 0) return null;

    const typeCounts = {
      numeric: 0,
      text: 0,
      date: 0,
      boolean: 0,
      mixed: 0,
      empty: 0,
    };

    for (const type of Object.values(columnTypes)) {
      typeCounts[type]++;
    }

    let totalNulls = 0;
    for (const row of rows) {
      for (const col of columns) {
        const val = row[col];
        if (val === null || val === undefined || val === '') {
          totalNulls++;
        }
      }
    }

    const totalCells = rows.length * columns.length;
    const nullPercentage = totalCells > 0 ? (totalNulls / totalCells) * 100 : 0;

    const uniqueValueSets: Set<string>[] = columns.map((col) => {
      return new Set(rows.map((r) => JSON.stringify(r[col])));
    });
    const totalUniqueValues = uniqueValueSets.reduce((acc, s) => acc + s.size, 0);

    const estimatedMemory = (totalCells * 50) / (1024 * 1024);

    const duplicateSet = new Set<string>();
    const hashSet = new Set<number>();
    let duplicateCount = 0;
    let hash: number;
    
    for (const row of rows) {
      hash = 0;
      for (const col of columns) {
        const val = row[col];
        const strVal = val === null || val === undefined ? 'null' : String(val);
        for (let i = 0; i < strVal.length; i++) {
          hash = ((hash << 5) - hash) + strVal.charCodeAt(i);
          hash |= 0;
        }
      }
      
      if (hashSet.has(hash)) {
        duplicateCount++;
      } else {
        hashSet.add(hash);
        duplicateSet.add(JSON.stringify(row));
      }
    }

    return {
      totalRows: rows.length,
      totalColumns: columns.length,
      numericColumnsCount: typeCounts.numeric,
      textColumnsCount: typeCounts.text,
      dateColumnsCount: typeCounts.date,
      booleanColumnsCount: typeCounts.boolean,
      totalNullValues: totalNulls,
      nullPercentage,
      totalUniqueValues,
      estimatedMemoryMB: estimatedMemory,
      duplicateRowCount: duplicateCount,
      columnTypes: typeCounts,
    };
  }, [rows, columns, columnTypes]);

  const columnStats = useMemo((): Record<string, ColumnStats> => {
    const stats: Record<string, ColumnStats> = {};

    for (const col of columns) {
      const values = rows.map((r) => r[col]);
      const type = columnTypes[col];

      if (type === 'numeric') {
        const numericValues = values.map((v) => {
          if (v === null || v === undefined || v === '') return NaN;
          return Number(v);
        }).filter((v) => !isNaN(v));

        const numericStats = computeNumericStats(values);
        const histogramData = histogram(numericValues);

        stats[col] = {
          column: col,
          type: 'numeric',
          count: numericValues.length,
          nullCount: values.filter((v) => v === null || v === undefined || v === '').length,
          uniqueCount: new Set(numericValues).size,
          ...numericStats,
          histogram: histogramData,
        };
      } else if (type === 'date' || dateColumns.includes(col)) {
        const dateAnalysis = analyzeDateColumn(values);

        if (dateAnalysis.isDateColumn) {
          stats[col] = {
            column: col,
            type: 'date',
            count: dateAnalysis.parsedDates.length,
            nullCount: values.length - dateAnalysis.parsedDates.length,
            uniqueCount: new Set(dateAnalysis.parsedDates).size,
            minDate: dateAnalysis.minDate,
            maxDate: dateAnalysis.maxDate,
            dateRangeDays: dateAnalysis.dateRangeDays,
            yearDistribution: dateAnalysis.yearDistribution,
            monthDistribution: dateAnalysis.monthDistribution,
            dayOfWeekDistribution: dateAnalysis.dayOfWeekDistribution,
            gapCount: dateAnalysis.gapCount,
          };
        } else {
          const nonNull = values.filter((v) => v !== null && v !== undefined && v !== '');
          const unique = new Set(nonNull.map(String));
          const stringLengths = nonNull.map((v) => String(v).length);

          stats[col] = {
            column: col,
            type: 'text',
            count: nonNull.length,
            nullCount: values.length - nonNull.length,
            uniqueCount: unique.size,
            uniquePercentage: nonNull.length > 0 ? (unique.size / nonNull.length) * 100 : 0,
            avgStringLength: stringLengths.length > 0 ? stringLengths.reduce((a, b) => a + b, 0) / stringLengths.length : 0,
            minStringLength: stringLengths.length > 0 ? Math.min(...stringLengths) : 0,
            maxStringLength: stringLengths.length > 0 ? Math.max(...stringLengths) : 0,
          };
        }
      } else {
        const nonNull = values.filter((v) => v !== null && v !== undefined && v !== '');
        const unique = new Set(nonNull.map(String));
        const stringLengths = nonNull.map((v) => String(v).length);
        const valueCounts: Record<string, number> = {};
        for (const v of nonNull) {
          const key = String(v);
          valueCounts[key] = (valueCounts[key] || 0) + 1;
        }
        const topValues = Object.entries(valueCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 10)
          .map(([value, count]) => ({ value, count, percentage: (count / nonNull.length) * 100 }));

        stats[col] = {
          column: col,
          type: 'text',
          count: nonNull.length,
          nullCount: values.length - nonNull.length,
          uniqueCount: unique.size,
          uniquePercentage: nonNull.length > 0 ? (unique.size / nonNull.length) * 100 : 0,
          avgStringLength: stringLengths.length > 0 ? stringLengths.reduce((a, b) => a + b, 0) / stringLengths.length : 0,
          minStringLength: stringLengths.length > 0 ? Math.min(...stringLengths) : 0,
          maxStringLength: stringLengths.length > 0 ? Math.max(...stringLengths) : 0,
          topValues,
          emptyStringCount: values.filter((v) => v !== null && v !== undefined && v !== '' && String(v).trim() === '').length,
        };
      }
    }

    return stats;
  }, [columns, rows, columnTypes, dateColumns]);

  const qualityReport = useMemo((): QualityReport | null => {
    if (rows.length === 0) return null;
    return generateQualityReport(rows, dateColumns);
  }, [rows, dateColumns]);

  const correlationMatrix = useMemo((): CorrelationMatrix | null => {
    if (numericColumns.length < 2) return null;

    const data: Record<string, number[]> = {};
    for (const col of numericColumns) {
      data[col] = rows.map((r) => {
        const v = r[col];
        return v === null || v === undefined || v === '' ? NaN : Number(v);
      }).filter((v) => !isNaN(v));
    }

    if (rows.length > 10000 && typeof Worker !== 'undefined') {
      return buildCorrelationMatrix(data);
    }

    return buildCorrelationMatrix(data);
  }, [numericColumns, rows]);

  const correlationProgress = useMemo((): number => {
    if (!correlationMatrix && numericColumns.length >= 2) {
      return 0;
    }
    return 100;
  }, [correlationMatrix, numericColumns]);

  return {
    rows,
    columns,
    columnTypes,
    numericColumns,
    dateColumns,
    summaryStats,
    columnStats,
    qualityReport,
    correlationMatrix,
  };
}
