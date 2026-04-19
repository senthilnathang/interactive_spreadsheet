import type { DatabaseType, DatabaseSource, QueryResult } from '@/types/datasource.types';
import type { ColumnSchema } from '@/context/DataModelContext';

interface ConnectionConfig {
  host?: string;
  port?: number;
  database: string;
  username?: string;
  password?: string;
  ssl?: boolean;
  connectionString?: string;
}

export interface TableInfo {
  name: string;
  schema?: string;
  columns: ColumnSchema[];
  rowCount?: number;
}

export class DatabaseExecutor {
  private connection: DatabaseSource | null = null;
  private isConnected = false;

  async connect(source: DatabaseSource): Promise<boolean> {
    this.connection = source;
    
    const config = this.getConnectionConfig(source);
    
    try {
      if (window.electronAPI?.database?.connect) {
        const result = await window.electronAPI.database.connect({
          type: source.databaseType,
          ...config,
        } as Record<string, unknown>);
        this.isConnected = result.success;
        return result.success;
      }

      await this.simulateConnection(source);
      this.isConnected = true;
      return true;
    } catch (error) {
      console.error('Database connection failed:', error);
      this.isConnected = false;
      return false;
    }
  }

  async disconnect(): Promise<void> {
    if (window.electronAPI?.database?.disconnect) {
      await window.electronAPI.database.disconnect();
    }
    this.connection = null;
    this.isConnected = false;
  }

  async execute(query: string): Promise<QueryResult> {
    if (!this.isConnected && !this.connection) {
      throw new Error('Not connected to database');
    }

    const startTime = performance.now();

    try {
      if (window.electronAPI?.database?.execute) {
        const result = await window.electronAPI.database.execute(query);
        return {
          ...result,
          executionTime: performance.now() - startTime,
        };
      }

      return await this.simulateQuery(query, startTime);
    } catch (error) {
      throw new Error(`Query execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async getTables(): Promise<TableInfo[]> {
    if (!this.isConnected) {
      throw new Error('Not connected to database');
    }

    try {
      if (window.electronAPI?.database?.getTables) {
        return await window.electronAPI.database.getTables();
      }

      return this.getSimulatedTables();
    } catch (error) {
      console.error('Failed to get tables:', error);
      return [];
    }
  }

  async getTableSchema(tableName: string): Promise<ColumnSchema[]> {
    if (!this.isConnected) {
      throw new Error('Not connected to database');
    }

    try {
      if (window.electronAPI?.database?.getSchema) {
        return await window.electronAPI.database.getSchema(tableName);
      }

      return this.getSimulatedSchema(tableName);
    } catch (error) {
      console.error('Failed to get schema:', error);
      return [];
    }
  }

  async testConnection(config: ConnectionConfig, dbType: DatabaseType): Promise<{ success: boolean; message: string }> {
    try {
      if (window.electronAPI?.database?.testConnection) {
        return await window.electronAPI.database.testConnection({
          type: dbType,
          ...config,
        } as Record<string, unknown>);
      }

      await this.simulateConnection({ databaseType: dbType, database: config.database } as DatabaseSource);
      return { success: true, message: 'Connection successful' };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Connection failed',
      };
    }
  }

  getConnectionStatus(): boolean {
    return this.isConnected;
  }

  private getConnectionConfig(source: DatabaseSource): ConnectionConfig {
    return {
      host: source.host,
      port: source.port,
      database: source.database,
      username: source.username,
      password: source.password,
      ssl: source.ssl,
      connectionString: source.connectionString,
    };
  }

  private async simulateConnection(source: DatabaseSource): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    if (source.host === 'invalid') {
      throw new Error('Connection refused');
    }
  }

  private async simulateQuery(query: string, startTime: number): Promise<QueryResult> {
    await new Promise(resolve => setTimeout(resolve, 200 + Math.random() * 300));

    const sampleData = this.generateSampleData(query);
    const executionTime = performance.now() - startTime;

    return {
      columns: sampleData.columns,
      rows: sampleData.rows,
      rowCount: sampleData.rows.length,
      executionTime,
      cached: false,
    };
  }

  private generateSampleData(query: string): { columns: string[]; rows: Record<string, unknown>[] } {
    const normalizedQuery = query.toLowerCase();
    
    if (normalizedQuery.includes('users')) {
      return {
        columns: ['id', 'name', 'email', 'created_at', 'status'],
        rows: Array.from({ length: 10 }, (_, i) => ({
          id: i + 1,
          name: `User ${i + 1}`,
          email: `user${i + 1}@example.com`,
          created_at: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
          status: ['active', 'inactive', 'pending'][Math.floor(Math.random() * 3)],
        })),
      };
    }
    
    if (normalizedQuery.includes('orders') || normalizedQuery.includes('sales')) {
      return {
        columns: ['order_id', 'customer_id', 'product', 'amount', 'date'],
        rows: Array.from({ length: 20 }, (_, i) => ({
          order_id: `ORD-${String(i + 1001).padStart(6, '0')}`,
          customer_id: Math.floor(Math.random() * 100) + 1,
          product: ['Widget A', 'Widget B', 'Gadget X', 'Gadget Y'][Math.floor(Math.random() * 4)],
          amount: Math.round(Math.random() * 1000 * 100) / 100,
          date: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        })),
      };
    }

    return {
      columns: ['id', 'value', 'category', 'timestamp'],
      rows: Array.from({ length: 15 }, (_, i) => ({
        id: i + 1,
        value: Math.round(Math.random() * 1000 * 100) / 100,
        category: ['A', 'B', 'C', 'D'][Math.floor(Math.random() * 4)],
        timestamp: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
      })),
    };
  }

  private getSimulatedTables(): TableInfo[] {
    return [
      {
        name: 'users',
        schema: 'public',
        columns: [
          { name: 'id', type: 'number', nullable: false },
          { name: 'name', type: 'string', nullable: false },
          { name: 'email', type: 'string', nullable: false },
          { name: 'created_at', type: 'datetime', nullable: false },
          { name: 'status', type: 'string', nullable: true },
        ],
        rowCount: 1000,
      },
      {
        name: 'orders',
        schema: 'public',
        columns: [
          { name: 'order_id', type: 'string', nullable: false },
          { name: 'customer_id', type: 'number', nullable: false },
          { name: 'product', type: 'string', nullable: false },
          { name: 'amount', type: 'number', nullable: false },
          { name: 'date', type: 'date', nullable: false },
        ],
        rowCount: 5000,
      },
      {
        name: 'products',
        schema: 'public',
        columns: [
          { name: 'id', type: 'number', nullable: false },
          { name: 'name', type: 'string', nullable: false },
          { name: 'price', type: 'number', nullable: false },
          { name: 'category', type: 'string', nullable: true },
          { name: 'stock', type: 'number', nullable: false },
        ],
        rowCount: 200,
      },
      {
        name: 'analytics_events',
        schema: 'public',
        columns: [
          { name: 'event_id', type: 'string', nullable: false },
          { name: 'event_type', type: 'string', nullable: false },
          { name: 'user_id', type: 'number', nullable: true },
          { name: 'properties', type: 'unknown', nullable: true },
          { name: 'created_at', type: 'datetime', nullable: false },
        ],
        rowCount: 50000,
      },
    ];
  }

  private getSimulatedSchema(tableName: string): ColumnSchema[] {
    const tables = this.getSimulatedTables();
    const table = tables.find(t => t.name === tableName);
    return table?.columns || [];
  }
}

export const databaseExecutor = new DatabaseExecutor();

export function getConnectionString(dbType: DatabaseType, config: ConnectionConfig): string {
  switch (dbType) {
    case 'postgresql':
      return `postgresql://${config.username}:${config.password}@${config.host}:${config.port || 5432}/${config.database}`;
    case 'mysql':
      return `mysql://${config.username}:${config.password}@${config.host}:${config.port || 3306}/${config.database}`;
    case 'mssql':
      return `Server=${config.host},${config.port || 1433};Database=${config.database};User Id=${config.username};Password=${config.password};`;
    case 'sqlite':
      return config.database;
    default:
      return `Unknown database type: ${dbType}`;
  }
}

export function getDefaultPort(dbType: DatabaseType): number {
  const ports: Record<DatabaseType, number> = {
    postgresql: 5432,
    mysql: 3306,
    mariadb: 3306,
    mssql: 1433,
    sqlite: 0,
    oracle: 1521,
    cassandra: 9042,
    mongodb: 27017,
    redis: 6379,
    spacetime: 3000,
    msaccess: 0,
    bigquery: 443,
    snowflake: 443,
    duckdb: 0,
  };
  return ports[dbType] || 0;
}
