export type DataSourceType = 
  | 'file'
  | 'database'
  | 'api'
  | 'spreadsheet';

export type FileType = 
  | 'csv'
  | 'xlsx'
  | 'xls'
  | 'ods'
  | 'json'
  | 'parquet';

export type DatabaseType =
  | 'postgresql'
  | 'mysql'
  | 'mariadb'
  | 'mssql'
  | 'sqlite'
  | 'oracle'
  | 'cassandra'
  | 'mongodb'
  | 'redis'
  | 'spacetime'
  | 'msaccess'
  | 'bigquery'
  | 'snowflake'
  | 'duckdb';

export interface FileSource {
  type: 'file';
  fileType: FileType;
  fileName: string;
  filePath: string;
  fileSize: number;
  lastModified: number;
}

export interface DatabaseSource {
  type: 'database';
  databaseType: DatabaseType;
  name: string;
  host?: string;
  port?: number;
  database: string;
  username?: string;
  password?: string;
  ssl?: boolean;
  connectionString?: string;
  connected: boolean;
  lastConnected?: number;
  tables?: string[];
}

export interface ApiSource {
  type: 'api';
  name: string;
  baseUrl: string;
  authType: 'none' | 'apiKey' | 'bearer' | 'basic' | 'oauth2';
  headers?: Record<string, string>;
  endpoints: ApiEndpoint[];
}

export interface ApiEndpoint {
  id: string;
  name: string;
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  queryParams?: Record<string, string>;
  body?: string;
  responseMapping?: Record<string, string>;
}

export type DataSource = FileSource | DatabaseSource | ApiSource;

export interface DataSourceConfig {
  id: string;
  name: string;
  type: DataSourceType;
  source: DataSource;
  createdAt: number;
  updatedAt: number;
  isActive: boolean;
  metadata?: {
    rowCount?: number;
    columnCount?: number;
    lastSync?: number;
    schema?: string;
  };
}

export interface QueryResult {
  columns: string[];
  rows: Record<string, unknown>[];
  rowCount: number;
  executionTime: number;
  cached: boolean;
}

export interface SavedQuery {
  id: string;
  name: string;
  description?: string;
  dataSourceId: string;
  query: string;
  createdAt: number;
  updatedAt: number;
}

export interface SavedChart {
  id: string;
  name: string;
  description?: string;
  dataSourceId: string;
  queryId: string;
  chartType: string;
  config: Record<string, unknown>;
  createdAt: number;
  updatedAt: number;
}

export interface SavedDashboard {
  id: string;
  name: string;
  description?: string;
  dataSourceId: string;
  layout: DashboardLayout;
  filters?: DashboardFilter[];
  createdAt: number;
  updatedAt: number;
}

export interface DashboardLayout {
  items: DashboardItem[];
}

export interface DashboardItem {
  id: string;
  type: 'chart' | 'table' | 'text' | 'filter';
  x: number;
  y: number;
  w: number;
  h: number;
  config: Record<string, unknown>;
}

export interface DashboardFilter {
  id: string;
  column: string;
  operator: string;
  value: unknown;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  defaultDataSource?: string;
  autoRefresh: boolean;
  refreshInterval: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role: 'admin' | 'editor' | 'viewer';
  createdAt: number;
  lastLogin?: number;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface Team {
  id: string;
  name: string;
  description?: string;
  members: TeamMember[];
  createdAt: number;
  dashboards: string[];
}

export interface TeamMember {
  userId: string;
  user?: User;
  role: 'owner' | 'admin' | 'member';
  joinedAt: number;
}

export interface ShareLink {
  id: string;
  resourceType: 'dashboard' | 'query' | 'chart';
  resourceId: string;
  token: string;
  permissions: 'view' | 'edit';
  expiresAt?: number;
  createdBy: string;
  createdAt: number;
}
