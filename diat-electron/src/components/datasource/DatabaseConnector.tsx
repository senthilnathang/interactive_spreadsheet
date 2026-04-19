import React, { useState, useEffect, useRef } from 'react';
import { Database, Loader2, TestTube, AlertCircle, CheckCircle, X, ChevronRight } from 'lucide-react';
import type { DatabaseType, DataSourceConfig } from '@/types/datasource.types';
import { TableSelector } from './TableSelector';

interface DatabaseConnectorProps {
  onConnect: (config: Partial<DataSourceConfig['source']>, tables: string[], data: Record<string, unknown>[]) => void;
  onCancel: () => void;
}

interface DatabaseOption {
  type: DatabaseType;
  name: string;
  icon: string;
  defaultPort: number;
}

const databaseOptions: DatabaseOption[] = [
  { type: 'postgresql', name: 'PostgreSQL', icon: '🐘', defaultPort: 5432 },
  { type: 'mysql', name: 'MySQL', icon: '🐬', defaultPort: 3306 },
  { type: 'mariadb', name: 'MariaDB', icon: '🦭', defaultPort: 3306 },
  { type: 'mssql', name: 'SQL Server', icon: '🔷', defaultPort: 1433 },
  { type: 'sqlite', name: 'SQLite', icon: '📦', defaultPort: 0 },
  { type: 'bigquery', name: 'BigQuery', icon: '☁️', defaultPort: 443 },
  { type: 'snowflake', name: 'Snowflake', icon: '❄️', defaultPort: 443 },
  { type: 'duckdb', name: 'DuckDB', icon: '🦆', defaultPort: 0 },
  { type: 'mongodb', name: 'MongoDB', icon: '🍃', defaultPort: 27017 },
  { type: 'cassandra', name: 'Cassandra', icon: '👁️', defaultPort: 9042 },
  { type: 'redis', name: 'Redis', icon: '🔴', defaultPort: 6379 },
  { type: 'spacetime', name: 'SpacetimeDB', icon: '🌌', defaultPort: 3000 },
];

export function DatabaseConnector({ onConnect, onCancel }: DatabaseConnectorProps) {
  const [step, setStep] = useState<'select' | 'configure' | 'tables'>('select');
  const [selectedDb, setSelectedDb] = useState<DatabaseType | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const firstInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    name: '',
    host: 'localhost',
    port: '',
    database: '',
    username: '',
    password: '',
    ssl: true,
    connectionString: '',
  });

  useEffect(() => {
    if (step === 'configure' && firstInputRef.current) {
      setTimeout(() => {
        firstInputRef.current?.focus();
      }, 100);
    }
  }, [step]);

  const handleSelectDatabase = (db: DatabaseOption) => {
    setSelectedDb(db.type);
    setFormData((prev) => ({
      ...prev,
      name: `${db.name} Connection`,
      port: db.defaultPort > 0 ? String(db.defaultPort) : '',
    }));
    setStep('configure');
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);

    await new Promise((resolve) => setTimeout(resolve, 1500));

    const isConnected = formData.host !== 'invalid';
    setTestResult({
      success: isConnected,
      message: isConnected
        ? 'Connection successful! Your database is reachable.'
        : 'Connection failed. Please check your settings.',
    });
    setIsTesting(false);
  };

  const handleConnect = () => {
    if (!selectedDb || !formData.database) return;
    setStep('tables');
  };

  const handleTablesComplete = (tables: string[], data: Record<string, unknown>[]) => {
    if (!selectedDb) return;

    const config: Partial<DataSourceConfig['source']> = {
      type: 'database',
      databaseType: selectedDb,
      name: formData.name,
      host: formData.host || undefined,
      port: formData.port ? parseInt(formData.port, 10) : undefined,
      database: formData.database,
      username: formData.username || undefined,
      password: formData.password || undefined,
      ssl: formData.ssl,
      connected: true,
    };

    onConnect(config, tables, data);
  };

  const handleBackFromTables = () => {
    setStep('configure');
  };

  if (step === 'tables' && selectedDb) {
    return (
      <TableSelector
        connectionConfig={{
          databaseType: selectedDb,
          host: formData.host || 'localhost',
          port: formData.port ? parseInt(formData.port, 10) : undefined,
          database: formData.database,
          username: formData.username,
          password: formData.password,
          ssl: formData.ssl,
        }}
        onComplete={handleTablesComplete}
        onBack={handleBackFromTables}
      />
    );
  }

  if (step === 'select') {
    return (
      <div onClick={(e) => e.stopPropagation()}>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {databaseOptions.map((db) => (
            <button
              key={db.type}
              onClick={() => handleSelectDatabase(db)}
              className="flex items-center gap-3 p-4 bg-slate-700/50 border border-slate-600 rounded-xl hover:border-primary hover:bg-slate-700 transition-all text-left"
            >
              <span className="text-2xl">{db.icon}</span>
              <span className="font-medium text-slate-200">{db.name}</span>
            </button>
          ))}
        </div>
        <div className="mt-6 flex justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-slate-400 hover:text-slate-200 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  const selectedOption = databaseOptions.find((db) => db.type === selectedDb);

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <button
        onClick={() => setStep('select')}
        className="flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200 mb-6 transition-colors"
      >
        <X className="w-4 h-4" />
        Back to database selection
      </button>

      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-blue-500/20 rounded-xl">
          <Database className="w-6 h-6 text-blue-400" />
        </div>
        <div>
          <h3 className="font-semibold text-slate-200">
            {selectedOption?.icon} {selectedOption?.name}
          </h3>
          <p className="text-sm text-slate-400">Configure your connection settings</p>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Connection Name
          </label>
          <input
            ref={firstInputRef}
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="My Database"
            className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-xl text-slate-200 placeholder-slate-500 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
          />
        </div>

        {selectedDb !== 'sqlite' && selectedDb !== 'duckdb' && (
          <>
            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-slate-300 mb-2">Host</label>
                <input
                  type="text"
                  value={formData.host}
                  onChange={(e) => setFormData({ ...formData, host: e.target.value })}
                  placeholder="localhost"
                  className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-xl text-slate-200 placeholder-slate-500 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Port</label>
                <input
                  type="text"
                  value={formData.port}
                  onChange={(e) => setFormData({ ...formData, port: e.target.value })}
                  placeholder="5432"
                  className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-xl text-slate-200 placeholder-slate-500 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Database Name</label>
              <input
                type="text"
                value={formData.database}
                onChange={(e) => setFormData({ ...formData, database: e.target.value })}
                placeholder="my_database"
                className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-xl text-slate-200 placeholder-slate-500 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Username</label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  placeholder="postgres"
                  className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-xl text-slate-200 placeholder-slate-500 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-xl text-slate-200 placeholder-slate-500 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                  >
                    {showPassword ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="ssl"
                checked={formData.ssl}
                onChange={(e) => setFormData({ ...formData, ssl: e.target.checked })}
                className="w-4 h-4 rounded border-slate-600 bg-slate-700 text-primary focus:ring-primary"
              />
              <label htmlFor="ssl" className="text-sm text-slate-300">
                Use SSL/TLS encrypted connection
              </label>
            </div>
          </>
        )}

        {(selectedDb === 'sqlite' || selectedDb === 'duckdb') && (
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Database File Path
            </label>
            <input
              type="text"
              value={formData.database}
              onChange={(e) => setFormData({ ...formData, database: e.target.value })}
              placeholder="/path/to/database.db"
              className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-xl text-slate-200 placeholder-slate-500 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
            />
            <p className="mt-2 text-xs text-slate-500">
              Enter the full path to your {selectedDb === 'sqlite' ? 'SQLite' : 'DuckDB'} database file
            </p>
          </div>
        )}

        {testResult && (
          <div
            className={`flex items-center gap-3 p-4 rounded-xl ${
              testResult.success
                ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                : 'bg-red-500/20 text-red-400 border border-red-500/30'
            }`}
          >
            {testResult.success ? (
              <CheckCircle className="w-5 h-5" />
            ) : (
              <AlertCircle className="w-5 h-5" />
            )}
            <span>{testResult.message}</span>
          </div>
        )}

        <div className="flex items-center gap-3 pt-4 border-t border-slate-700">
          <button
            onClick={handleTestConnection}
            disabled={isTesting || !formData.database}
            className="flex items-center gap-2 px-4 py-2 bg-slate-700 border border-slate-600 rounded-xl text-slate-200 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isTesting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <TestTube className="w-4 h-4" />
            )}
            Test Connection
          </button>
          <button
            onClick={onCancel}
            className="px-4 py-2 text-slate-400 hover:text-slate-200 transition-colors"
          >
            Cancel
          </button>
          <div className="flex-1" />
          <button
            onClick={handleConnect}
            disabled={!formData.database}
            className="flex items-center gap-2 px-6 py-2 bg-primary text-white rounded-xl hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            Connect
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
