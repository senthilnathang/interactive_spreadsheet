export interface ParsedFile {
  sheets: ParsedSheet[];
  metadata: FileMetadata;
}

export interface ParsedSheet {
  name: string;
  data: Record<string, unknown>[];
  rowCount: number;
  colCount: number;
}

export interface FileMetadata {
  name: string;
  path: string;
  size: number;
  modified: Date;
  sheets: string[];
}

export interface ColumnMeta {
  name: string;
  type: 'numeric' | 'text' | 'date' | 'boolean' | 'mixed' | 'empty';
  nullCount: number;
  uniqueCount: number;
}
