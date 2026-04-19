import * as XLSX from 'xlsx';
import type { ParsedFile, ParsedSheet, FileMetadata } from '@/types/file.types';

export function parseCSV(
  content: string,
  sheetName: string = 'Sheet1'
): ParsedSheet {
  const workbook = XLSX.read(content, { type: 'string', cellDates: true });
  const worksheet = workbook.Sheets[workbook.SheetNames[0]];
  
  const jsonData = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
    defval: null,
    raw: false,
  });
  
  const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');
  
  return {
    name: sheetName,
    data: jsonData,
    rowCount: jsonData.length,
    colCount: range.e.c - range.s.c + 1,
  };
}

export function parseBuffer(
  buffer: ArrayBuffer,
  options?: { sheetName?: string }
): ParsedFile {
  const uint8Array = new Uint8Array(buffer);
  const workbook = XLSX.read(uint8Array, { type: 'array', cellDates: true });
  
  const sheets: ParsedSheet[] = [];
  const targetSheets = options?.sheetName
    ? [options.sheetName]
    : workbook.SheetNames;
  
  for (const name of targetSheets) {
    const worksheet = workbook.Sheets[name];
    if (!worksheet) continue;
    
    const jsonData = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
      defval: null,
      raw: false,
    });
    
    const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');
    
    sheets.push({
      name,
      data: jsonData,
      rowCount: jsonData.length,
      colCount: range.e.c - range.s.c + 1,
    });
  }
  
  return {
    sheets,
    metadata: {
      name: 'file',
      path: '',
      size: buffer.byteLength,
      modified: new Date(),
      sheets: workbook.SheetNames,
    },
  };
}

export function parseFileWithMeta(
  buffer: ArrayBuffer,
  fileName: string,
  filePath: string,
  fileSize: number,
  lastModified: number,
  options?: { sheetName?: string }
): ParsedFile {
  const uint8Array = new Uint8Array(buffer);
  const workbook = XLSX.read(uint8Array, { type: 'array', cellDates: true });
  
  const sheets: ParsedSheet[] = [];
  const targetSheets = options?.sheetName
    ? [options.sheetName]
    : workbook.SheetNames;
  
  for (const name of targetSheets) {
    const worksheet = workbook.Sheets[name];
    if (!worksheet) continue;
    
    const jsonData = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
      defval: null,
      raw: false,
    });
    
    const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');
    
    sheets.push({
      name,
      data: jsonData,
      rowCount: jsonData.length,
      colCount: range.e.c - range.s.c + 1,
    });
  }
  
  const metadata: FileMetadata = {
    name: fileName,
    path: filePath,
    size: fileSize,
    modified: new Date(lastModified),
    sheets: workbook.SheetNames,
  };
  
  return { sheets, metadata };
}

export function getColumns(sheet: ParsedSheet): string[] {
  if (sheet.data.length === 0) return [];
  return Object.keys(sheet.data[0]);
}

export function getColumnValues(
  sheet: ParsedSheet,
  columnName: string
): unknown[] {
  return sheet.data.map((row) => row[columnName]);
}

export function detectColumnType(
  values: unknown[]
): 'numeric' | 'text' | 'date' | 'boolean' | 'mixed' | 'empty' {
  const nonNullValues = values.filter((v) => v !== null && v !== undefined && v !== '');
  
  if (nonNullValues.length === 0) return 'empty';
  
  let numericCount = 0;
  let dateCount = 0;
  let booleanCount = 0;
  let textCount = 0;
  
  for (const value of nonNullValues) {
    const strValue = String(value).trim();
    
    if (strValue.toLowerCase() === 'true' || strValue.toLowerCase() === 'false') {
      booleanCount++;
    } else if (!isNaN(Number(strValue)) && strValue !== '') {
      numericCount++;
    } else if (!isNaN(Date.parse(strValue)) && strValue.length > 5) {
      dateCount++;
    } else {
      textCount++;
    }
  }
  
  const total = nonNullValues.length;
  const threshold = 0.8;
  
  if (numericCount / total >= threshold) return 'numeric';
  if (dateCount / total >= threshold) return 'date';
  if (booleanCount / total >= threshold) return 'boolean';
  if (textCount / total >= threshold) return 'text';
  
  return 'mixed';
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export function isLargeFile(size: number, thresholdMB: number = 50): boolean {
  return size > thresholdMB * 1024 * 1024;
}
