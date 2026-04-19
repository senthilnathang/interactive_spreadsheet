import React, { useState, useEffect } from 'react';
import {
  Database,
  Globe,
  Link2,
  Plug,
  Plus,
  Trash2,
  RefreshCw,
  CheckCircle,
  XCircle,
  Loader2,
  Settings,
  FileJson,
  Table,
  Download,
} from 'lucide-react';

type ConnectorType = 'postgresql' | 'mysql' | 'sqlite' | 'rest-api' | 'csv-url';

interface Connection {
  id: string;
  name: string;
  type: ConnectorType;
  config: Record<string, string>;
  status: 'connected' | 'disconnected' | 'error';
  lastSync?: Date;
}

interface ApiEndpoint {
  id: string;
  name: string;
  url: string;
  method: 'GET' | 'POST';
  headers: Record<string, string>;
  body?: string;
}

function generateId(): string {
  return Math.random().toString(36).substr(2, 9);
}

export function DataConnectors() {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [selectedConnection, setSelectedConnection] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'connections' | 'api'>('connections');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newConnectionType, setNewConnectionType] = useState<ConnectorType>('postgresql');

  const [apiEndpoints, setApiEndpoints] = useState<ApiEndpoint[]>([]);
  const [showApiModal, setShowApiModal] = useState(false);
  const [newEndpoint, setNewEndpoint] = useState<Partial<ApiEndpoint>>({
    name: '',
    url: '',
    method: 'GET',
    headers: {},
  });

  const addConnection = () => {
    const newConn: Connection = {
      id: generateId(),
      name: `New ${newConnectionType}`,
      type: newConnectionType,
      config: {},
      status: 'disconnected',
    };
    setConnections([...connections, newConn]);
    setShowAddModal(false);
  };

  const removeConnection = (id: string) => {
    setConnections(connections.filter(c => c.id !== id));
    if (selectedConnection === id) setSelectedConnection(null);
  };

  const updateConnection = (id: string, updates: Partial<Connection>) => {
    setConnections(connections.map(c => c.id === id ? { ...c, ...updates } : c));
  };

  const testConnection = async (id: string) => {
    updateConnection(id, { status: 'connected' as const });
  };

  const addApiEndpoint = () => {
    if (newEndpoint.name && newEndpoint.url) {
      setApiEndpoints([...apiEndpoints, {
        id: generateId(),
        name: newEndpoint.name!,
        url: newEndpoint.url!,
        method: newEndpoint.method || 'GET',
        headers: newEndpoint.headers || {},
        body: newEndpoint.body,
      }]);
      setShowApiModal(false);
      setNewEndpoint({ name: '', url: '', method: 'GET', headers: {} });
    }
  };

  const removeApiEndpoint = (id: string) => {
    setApiEndpoints(apiEndpoints.filter(e => e.id !== id));
  };

  const fetchApiData = async (endpoint: ApiEndpoint) => {
    try {
      const response = await fetch(endpoint.url, {
        method: endpoint.method,
        headers: endpoint.headers,
        body: endpoint.method === 'POST' ? endpoint.body : undefined,
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      
      const data = await response.json();
      console.log('API Response:', data);
      alert(`Fetched data from ${endpoint.name}. Check console for details.`);
    } catch (error) {
      alert(`Error fetching data: ${error}`);
    }
  };

  const ConnectionForm = ({ connection }: { connection: Connection }) => {
    const [config, setConfig] = useState<Record<string, string>>(connection.config || {});
    const [connectionName, setConnectionName] = useState(connection.name);

    useEffect(() => {
      setConfig(connection.config || {});
      setConnectionName(connection.name);
    }, [connection.id]);

    const updateConfig = (key: string, value: string) => {
      const newConfig = { ...config, [key]: value };
      setConfig(newConfig);
      updateConnection(connection.id, { config: newConfig });
    };

    const updateName = (name: string) => {
      setConnectionName(name);
      updateConnection(connection.id, { name });
    };

    if (connection.type === 'postgresql' || connection.type === 'mysql') {
      return (
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Connection Name</label>
            <input
              type="text"
              value={connectionName}
              onChange={(e) => updateName(e.target.value)}
              className="w-full p-2 border rounded-lg mt-1 bg-background"
              placeholder="My Database"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Host</label>
            <input
              type="text"
              value={config.host ?? ''}
              onChange={(e) => updateConfig('host', e.target.value)}
              className="w-full p-2 border rounded-lg mt-1 bg-background"
              placeholder="localhost"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Port</label>
              <input
                type="text"
                value={config.port ?? (connection.type === 'postgresql' ? '5432' : '3306')}
                onChange={(e) => updateConfig('port', e.target.value)}
                className="w-full p-2 border rounded-lg mt-1 bg-background"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Database</label>
              <input
                type="text"
                value={config.database ?? ''}
                onChange={(e) => updateConfig('database', e.target.value)}
                className="w-full p-2 border rounded-lg mt-1 bg-background"
                placeholder="mydb"
              />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">Username</label>
            <input
              type="text"
              value={config.username ?? ''}
              onChange={(e) => updateConfig('username', e.target.value)}
              className="w-full p-2 border rounded-lg mt-1 bg-background"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Password</label>
            <input
              type="password"
              value={config.password ?? ''}
              onChange={(e) => updateConfig('password', e.target.value)}
              className="w-full p-2 border rounded-lg mt-1 bg-background"
            />
          </div>
          <div>
            <label className="text-sm font-medium">SQL Query</label>
            <textarea
              value={config.query ?? 'SELECT * FROM table_name LIMIT 100'}
              onChange={(e) => updateConfig('query', e.target.value)}
              className="w-full p-2 border rounded-lg mt-1 font-mono text-sm h-24 bg-background"
              placeholder="SELECT * FROM table_name"
            />
          </div>
        </div>
      );
    }

    if (connection.type === 'sqlite') {
      return (
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Connection Name</label>
            <input
              type="text"
              value={connectionName}
              onChange={(e) => updateName(e.target.value)}
              className="w-full p-2 border rounded-lg mt-1 bg-background"
              placeholder="My SQLite DB"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Database File Path</label>
            <input
              type="text"
              value={config.path ?? ''}
              onChange={(e) => updateConfig('path', e.target.value)}
              className="w-full p-2 border rounded-lg mt-1 bg-background"
              placeholder="/path/to/database.db"
            />
          </div>
          <div>
            <label className="text-sm font-medium">SQL Query</label>
            <textarea
              value={config.query ?? 'SELECT * FROM table_name LIMIT 100'}
              onChange={(e) => updateConfig('query', e.target.value)}
              className="w-full p-2 border rounded-lg mt-1 font-mono text-sm h-24 bg-background"
              placeholder="SELECT * FROM table_name"
            />
          </div>
        </div>
      );
    }

    if (connection.type === 'rest-api') {
      return (
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Connection Name</label>
            <input
              type="text"
              value={connectionName}
              onChange={(e) => updateName(e.target.value)}
              className="w-full p-2 border rounded-lg mt-1 bg-background"
              placeholder="My API"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Base URL</label>
            <input
              type="text"
              value={config.baseUrl ?? ''}
              onChange={(e) => updateConfig('baseUrl', e.target.value)}
              className="w-full p-2 border rounded-lg mt-1 bg-background"
              placeholder="https://api.example.com"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Endpoint</label>
            <input
              type="text"
              value={config.endpoint ?? '/data'}
              onChange={(e) => updateConfig('endpoint', e.target.value)}
              className="w-full p-2 border rounded-lg mt-1 bg-background"
              placeholder="/data"
            />
          </div>
          <div>
            <label className="text-sm font-medium">API Key (optional)</label>
            <input
              type="password"
              value={config.apiKey ?? ''}
              onChange={(e) => updateConfig('apiKey', e.target.value)}
              className="w-full p-2 border rounded-lg mt-1 bg-background"
            />
          </div>
        </div>
      );
    }

    if (connection.type === 'csv-url') {
      return (
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Connection Name</label>
            <input
              type="text"
              value={connectionName}
              onChange={(e) => updateName(e.target.value)}
              className="w-full p-2 border rounded-lg mt-1 bg-background"
              placeholder="My CSV Source"
            />
          </div>
          <div>
            <label className="text-sm font-medium">CSV URL</label>
            <input
              type="text"
              value={config.url ?? ''}
              onChange={(e) => updateConfig('url', e.target.value)}
              className="w-full p-2 border rounded-lg mt-1 bg-background"
              placeholder="https://example.com/data.csv"
            />
          </div>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={config.hasHeader !== 'false'}
                onChange={(e) => updateConfig('hasHeader', e.target.checked ? 'true' : 'false')}
                className="rounded"
              />
              <span className="text-sm">Has Header Row</span>
            </label>
          </div>
          <div>
            <label className="text-sm font-medium">Delimiter</label>
            <select
              value={config.delimiter ?? ','}
              onChange={(e) => updateConfig('delimiter', e.target.value)}
              className="w-full p-2 border rounded-lg mt-1 bg-background"
            >
              <option value=",">Comma (,)</option>
              <option value=";">Semicolon (;)</option>
              <option value="\t">Tab</option>
              <option value="|">Pipe (|)</option>
            </select>
          </div>
        </div>
      );
    }

    return null;
  };

  const ConnectorIcon = ({ type }: { type: ConnectorType }) => {
    switch (type) {
      case 'postgresql':
      case 'mysql':
      case 'sqlite':
        return <Database className="w-5 h-5" />;
      case 'rest-api':
        return <Globe className="w-5 h-5" />;
      case 'csv-url':
        return <FileJson className="w-5 h-5" />;
      default:
        return <Plug className="w-5 h-5" />;
    }
  };

  const StatusBadge = ({ status }: { status: Connection['status'] }) => {
    if (status === 'connected') {
      return <span className="flex items-center gap-1 text-sm text-green-600"><CheckCircle className="w-4 h-4" /> Connected</span>;
    }
    if (status === 'error') {
      return <span className="flex items-center gap-1 text-sm text-red-600"><XCircle className="w-4 h-4" /> Error</span>;
    }
    return <span className="flex items-center gap-1 text-sm text-gray-500"><XCircle className="w-4 h-4" /> Disconnected</span>;
  };

  return (
    <div className="flex h-full">
      <div className="w-72 border-r bg-card p-4 overflow-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Data Connectors</h2>
          <button
            onClick={() => setActiveTab(activeTab === 'connections' ? 'api' : 'connections')}
            className="text-xs px-2 py-1 border rounded hover:bg-muted"
          >
            {activeTab === 'connections' ? 'API' : 'DB'}
          </button>
        </div>

        {activeTab === 'connections' ? (
          <>
            <button
              onClick={() => { setNewConnectionType('postgresql'); setShowAddModal(true); }}
              className="w-full flex items-center justify-center gap-2 p-3 border border-dashed rounded-lg hover:border-primary transition-colors mb-4"
            >
              <Plus className="w-4 h-4" />
              <span>Add Database</span>
            </button>

            <div className="space-y-2">
              {connections.map(conn => (
                <div
                  key={conn.id}
                  onClick={() => setSelectedConnection(conn.id)}
                  className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                    selectedConnection === conn.id ? 'border-primary bg-primary/10' : 'hover:border-primary/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ConnectorIcon type={conn.type} />
                      <span className="font-medium text-sm">{conn.name}</span>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); removeConnection(conn.id); }}
                      className="text-red-500 hover:bg-red-50 rounded p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="mt-2">
                    <StatusBadge status={conn.status} />
                  </div>
                </div>
              ))}

              {connections.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <Database className="w-12 h-12 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No connections yet</p>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <button
              onClick={() => setShowApiModal(true)}
              className="w-full flex items-center justify-center gap-2 p-3 border border-dashed rounded-lg hover:border-primary transition-colors mb-4"
            >
              <Plus className="w-4 h-4" />
              <span>Add API Endpoint</span>
            </button>

            <div className="space-y-2">
              {apiEndpoints.map(endpoint => (
                <div
                  key={endpoint.id}
                  className="p-3 border rounded-lg"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-medium text-sm">{endpoint.name}</span>
                      <p className="text-xs text-muted-foreground truncate">{endpoint.url}</p>
                    </div>
                    <button
                      onClick={() => removeApiEndpoint(endpoint.id)}
                      className="text-red-500 hover:bg-red-50 rounded p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={() => fetchApiData(endpoint)}
                      className="flex-1 flex items-center justify-center gap-1 px-2 py-1 bg-primary text-primary-foreground rounded text-xs"
                    >
                      <Download className="w-3 h-3" /> Fetch
                    </button>
                  </div>
                </div>
              ))}

              {apiEndpoints.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <Globe className="w-12 h-12 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No API endpoints</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        {selectedConnection ? (
          <>
            <div className="border-b bg-card p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ConnectorIcon type={connections.find(c => c.id === selectedConnection)?.type || 'postgresql'} />
                <span className="font-medium">{connections.find(c => c.id === selectedConnection)?.name}</span>
                <StatusBadge status={connections.find(c => c.id === selectedConnection)?.status || 'disconnected'} />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => testConnection(selectedConnection)}
                  className="flex items-center gap-2 px-4 py-2 border rounded-lg hover:bg-muted"
                >
                  <RefreshCw className="w-4 h-4" />
                  Test
                </button>
                <button className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90">
                  <Download className="w-4 h-4" />
                  Import Data
                </button>
              </div>
            </div>

            <div className="flex-1 p-6 overflow-auto">
              <ConnectionForm key={selectedConnection} connection={connections.find(c => c.id === selectedConnection)!} />
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
            <Settings className="w-16 h-16 mb-4 opacity-30" />
            <p className="text-lg">Select a connection to configure</p>
            <p className="text-sm mt-1">Or add a new database / API endpoint</p>
          </div>
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-card border rounded-lg p-6 w-96">
            <h3 className="text-lg font-semibold mb-4">Add Database Connection</h3>
            <div className="space-y-2 mb-4">
              {[
                { type: 'postgresql', label: 'PostgreSQL', icon: <Database className="w-4 h-4" /> },
                { type: 'mysql', label: 'MySQL', icon: <Database className="w-4 h-4" /> },
                { type: 'sqlite', label: 'SQLite', icon: <Database className="w-4 h-4" /> },
                { type: 'csv-url', label: 'CSV URL', icon: <FileJson className="w-4 h-4" /> },
              ].map(item => (
                <button
                  key={item.type}
                  onClick={() => setNewConnectionType(item.type as ConnectorType)}
                  className={`w-full flex items-center gap-3 p-3 border rounded-lg transition-colors ${
                    newConnectionType === item.type ? 'border-primary bg-primary/10' : 'hover:border-primary/50'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowAddModal(false)}
                className="flex-1 p-2 border rounded-lg hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={addConnection}
                className="flex-1 p-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      {showApiModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-card border rounded-lg p-6 w-[500px]">
            <h3 className="text-lg font-semibold mb-4">Add API Endpoint</h3>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Name</label>
                <input
                  type="text"
                  value={newEndpoint.name}
                  onChange={(e) => setNewEndpoint({ ...newEndpoint, name: e.target.value })}
                  className="w-full p-2 border rounded-lg mt-1"
                  placeholder="My API"
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                  <label className="text-sm font-medium">URL</label>
                  <input
                    type="text"
                    value={newEndpoint.url}
                    onChange={(e) => setNewEndpoint({ ...newEndpoint, url: e.target.value })}
                    className="w-full p-2 border rounded-lg mt-1"
                    placeholder="https://api.example.com/data"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Method</label>
                  <select
                    value={newEndpoint.method}
                    onChange={(e) => setNewEndpoint({ ...newEndpoint, method: e.target.value as 'GET' | 'POST' })}
                    className="w-full p-2 border rounded-lg mt-1"
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                  </select>
                </div>
              </div>
              {newEndpoint.method === 'POST' && (
                <div>
                  <label className="text-sm font-medium">Body (JSON)</label>
                  <textarea
                    value={newEndpoint.body}
                    onChange={(e) => setNewEndpoint({ ...newEndpoint, body: e.target.value })}
                    className="w-full p-2 border rounded-lg mt-1 font-mono text-sm h-24"
                    placeholder='{"key": "value"}'
                  />
                </div>
              )}
            </div>
            <div className="flex gap-2 mt-6">
              <button
                onClick={() => setShowApiModal(false)}
                className="flex-1 p-2 border rounded-lg hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={addApiEndpoint}
                disabled={!newEndpoint.name || !newEndpoint.url}
                className="flex-1 p-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
              >
                Add Endpoint
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
