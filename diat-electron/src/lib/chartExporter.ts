import * as XLSX from 'xlsx';
import type { ParsedFile } from '@/types/file.types';

export interface ChartData {
  type: 'bar' | 'line' | 'pie' | 'scatter' | 'area' | 'donut';
  title: string;
  data: Record<string, unknown>[];
  xAxis?: string;
  yAxis?: string;
  nameField?: string;
  valueField?: string;
  width?: number;
  height?: number;
}

export interface DashboardExport {
  version: string;
  exportedAt: string;
  sourceFile: string;
  charts: ChartData[];
  rawData?: Record<string, unknown>[];
}

export async function exportDashboardToExcel(
  charts: ChartData[],
  rawData: Record<string, unknown>[],
  sourceFileName: string
): Promise<Uint8Array> {
  const wb = XLSX.utils.book_new();

  const dashSheetData: (string | number)[][] = [];
  let chartRow = 0;

  for (const chart of charts) {
    dashSheetData.push([chart.title]);
    dashSheetData.push([]);
    dashSheetData.push([chart.nameField || 'Category', chart.valueField || 'Value']);
    chartRow = dashSheetData.length;

    if (chart.type === 'scatter') {
      for (const item of chart.data.slice(0, 200)) {
        dashSheetData.push([
          Number((item as Record<string, unknown>).x) || 0,
          Number((item as Record<string, unknown>).y) || 0,
        ]);
      }
    } else {
      for (const item of chart.data.slice(0, 50)) {
        dashSheetData.push([
          String((item as Record<string, unknown>)[chart.nameField || 'name'] || ''),
          Number((item as Record<string, unknown>)[chart.valueField || 'value']) || 0,
        ]);
      }
    }

    dashSheetData.push([]);
    dashSheetData.push([]);
  }

  const dashSheet = XLSX.utils.aoa_to_sheet(dashSheetData);
  XLSX.utils.book_append_sheet(wb, dashSheet, 'Dashboard');

  const rawSheetData: (string | number)[][] = [];
  if (rawData.length > 0) {
    const headers = Object.keys(rawData[0]);
    rawSheetData.push(headers);

    for (const row of rawData.slice(0, 10000)) {
      rawSheetData.push(
        headers.map(h => {
          const val = row[h];
          return val !== undefined && val !== null ? String(val) : '';
        })
      );
    }
  }

  const rawSheet = XLSX.utils.aoa_to_sheet(rawSheetData);
  XLSX.utils.book_append_sheet(wb, rawSheet, 'Raw Data');

  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return new Uint8Array(wbout);
}

export function exportChartConfigJSON(
  charts: ChartData[],
  rawData: Record<string, unknown>[],
  sourceFileName: string
): string {
  const config: DashboardExport = {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    sourceFile: sourceFileName,
    charts,
    rawData: rawData.slice(0, 1000),
  };
  return JSON.stringify(config, null, 2);
}

export function importChartConfigJSON(json: string): DashboardExport | null {
  try {
    const config = JSON.parse(json);
    if (config.version && config.charts) {
      return config as DashboardExport;
    }
    return null;
  } catch {
    return null;
  }
}
