import * as fs from 'fs';
import * as path from 'path';
import * as XLSX from 'xlsx';

export interface FileInfo {
  name: string;
  path: string;
  size: number;
  modified: Date;
  sheets: string[];
}

export interface ParsedSheet {
  name: string;
  data: Record<string, unknown>[];
  rowCount: number;
  colCount: number;
}

export async function readFileBuffer(filePath: string): Promise<Buffer> {
  return fs.promises.readFile(filePath);
}

export async function getFileInfo(filePath: string): Promise<FileInfo> {
  const stats = await fs.promises.stat(filePath);
  const buffer = await readFileBuffer(filePath);
  
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: 'buffer' });
  } catch {
    workbook = XLSX.read(buffer, { type: 'buffer', sheetRows: 1 });
  }
  
  return {
    name: path.basename(filePath),
    path: filePath,
    size: stats.size,
    modified: stats.mtime,
    sheets: workbook.SheetNames,
  };
}

export async function parseFile(
  filePath: string,
  sheetName?: string
): Promise<ParsedSheet[]> {
  const buffer = await readFileBuffer(filePath);
  const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });
  
  const sheets: ParsedSheet[] = [];
  const targetSheets = sheetName 
    ? [sheetName] 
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
  
  return sheets;
}

export async function writeFile(
  filePath: string,
  data: Buffer | string
): Promise<void> {
  const dir = path.dirname(filePath);
  await fs.promises.mkdir(dir, { recursive: true });
  await fs.promises.writeFile(filePath, data);
}

export async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.promises.access(filePath);
    return true;
  } catch {
    return false;
  }
}
