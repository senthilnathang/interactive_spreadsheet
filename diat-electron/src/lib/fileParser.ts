export interface ParsedFile {
  data: Record<string, unknown>[];
  columns: ColumnSchema[];
  rowCount: number;
  sheetName?: string;
}

interface ColumnSchema {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'datetime' | 'unknown';
  nullable: boolean;
  sample?: unknown;
}

export async function parseCSV(content: string): Promise<ParsedFile> {
  const lines = content.split('\n').filter(line => line.trim());
  if (lines.length === 0) return { data: [], columns: [], rowCount: 0 };

  const headers = parseCSVLine(lines[0]);
  const data: Record<string, unknown>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    const row: Record<string, unknown> = {};
    headers.forEach((header, idx) => {
      const value = values[idx]?.trim() || '';
      row[header] = convertValue(value);
    });
    data.push(row);
  }

  const columns = inferColumns(headers, data);
  return { data, columns, rowCount: data.length };
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];

    if (char === '"' && inQuotes && nextChar === '"') {
      current += '"';
      i++;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);

  return result;
}

function convertValue(value: string): unknown {
  if (value === '') return null;
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (!isNaN(Number(value)) && value !== '') return Number(value);
  return value;
}

export async function parseJSON(content: string): Promise<ParsedFile> {
  const parsed = JSON.parse(content);
  let data: Record<string, unknown>[];

  if (Array.isArray(parsed)) {
    data = parsed;
  } else if (typeof parsed === 'object' && parsed !== null) {
    const key = Object.keys(parsed)[0];
    data = Array.isArray(parsed[key]) ? parsed[key] : [parsed];
  } else {
    return { data: [], columns: [], rowCount: 0 };
  }

  data = data.filter(row => typeof row === 'object' && row !== null);
  const columns = inferColumnsFromData(data);
  return { data, columns, rowCount: data.length };
}

export async function parseExcel(buffer: ArrayBuffer, _sheetIndex: number = 0): Promise<ParsedFile> {
  const XLSX = await import('xlsx');
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const jsonData = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet);

  const columns = inferColumnsFromData(jsonData);
  return { data: jsonData, columns, rowCount: jsonData.length, sheetName };
}

export async function parseParquet(_buffer: ArrayBuffer): Promise<ParsedFile> {
  throw new Error('Parquet parsing not implemented yet. Please convert to CSV or Excel format.');
}

export async function parseFile(file: File): Promise<ParsedFile> {
  const ext = file.name.split('.').pop()?.toLowerCase();
  const buffer = await file.arrayBuffer();

  switch (ext) {
    case 'csv':
      const csvText = new TextDecoder().decode(buffer);
      return parseCSV(csvText);
    case 'json':
      const jsonText = new TextDecoder().decode(buffer);
      return parseJSON(jsonText);
    case 'xlsx':
    case 'xls':
    case 'ods':
      return parseExcel(buffer);
    case 'parquet':
      return parseParquet(buffer);
    default:
      throw new Error(`Unsupported file type: ${ext}`);
  }
}

function inferColumns(headers: string[], data: Record<string, unknown>[]): ColumnSchema[] {
  return headers.map(name => {
    const values = data.map(row => row[name]).filter(v => v != null);
    return {
      name,
      type: inferType(values),
      nullable: data.some(row => row[name] == null),
      sample: values[0],
    };
  });
}

function inferColumnsFromData(data: Record<string, unknown>[]): ColumnSchema[] {
  if (data.length === 0) return [];
  return inferColumns(Object.keys(data[0]), data);
}

function inferType(values: unknown[]): ColumnSchema['type'] {
  if (values.length === 0) return 'unknown';

  const sample = values.slice(0, 100);
  
  if (sample.every(v => typeof v === 'number')) return 'number';
  if (sample.every(v => typeof v === 'boolean')) return 'boolean';
  
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (sample.every(v => typeof v === 'string' && dateRegex.test(v))) return 'date';
  
  const datetimeRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
  if (sample.every(v => typeof v === 'string' && datetimeRegex.test(v))) return 'datetime';

  return 'string';
}
