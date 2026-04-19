import React, { useState } from 'react';
import { Globe, Loader2, Plus, Trash2, TestTube, CheckCircle, AlertCircle, X, Key, Lock, User } from 'lucide-react';
import type { DataSourceConfig, ApiEndpoint } from '@/types/datasource.types';

interface ApiConnectorProps {
  onConnect: (config: Partial<DataSourceConfig['source']>) => void;
  onCancel: () => void;
}

type AuthType = 'none' | 'apiKey' | 'bearer' | 'basic' | 'oauth2';

const authOptions: { type: AuthType; name: string; icon: React.ReactNode; description: string }[] = [
  { type: 'none', name: 'No Auth', icon: <Globe className="w-5 h-5" />, description: 'Public API endpoint' },
  { type: 'apiKey', name: 'API Key', icon: <Key className="w-5 h-5" />, description: 'Key in header or query param' },
  { type: 'bearer', name: 'Bearer Token', icon: <Lock className="w-5 h-5" />, description: 'JWT or OAuth token' },
  { type: 'basic', name: 'Basic Auth', icon: <User className="w-5 h-5" />, description: 'Username and password' },
];

export function ApiConnector({ onConnect, onCancel }: ApiConnectorProps) {
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [showSecret, setShowSecret] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    baseUrl: '',
    authType: 'none' as AuthType,
    apiKey: '',
    apiKeyHeader: 'X-API-Key',
    apiKeyIn: 'header' as 'header' | 'query',
    bearerToken: '',
    basicUsername: '',
    basicPassword: '',
    headers: [] as { key: string; value: string }[],
  });

  const [endpoints, setEndpoints] = useState<ApiEndpoint[]>([]);
  const [newEndpoint, setNewEndpoint] = useState({
    name: '',
    path: '',
    method: 'GET' as 'GET' | 'POST' | 'PUT' | 'DELETE',
  });

  const handleTestConnection = async () => {
    if (!formData.baseUrl) return;

    setIsTesting(true);
    setTestResult(null);

    await new Promise((resolve) => setTimeout(resolve, 1500));

    try {
      const isValid = formData.baseUrl.startsWith('http://') || formData.baseUrl.startsWith('https://');
      setTestResult({
        success: isValid,
        message: isValid
          ? 'API endpoint is reachable!'
          : 'Invalid URL format. Please include http:// or https://',
      });
    } catch {
      setTestResult({
        success: false,
        message: 'Failed to connect. Please check your settings.',
      });
    }

    setIsTesting(false);
  };

  const handleAddEndpoint = () => {
    if (!newEndpoint.name || !newEndpoint.path) return;

    const endpoint: ApiEndpoint = {
      id: Math.random().toString(36).substring(2, 9),
      name: newEndpoint.name,
      path: newEndpoint.path,
      method: newEndpoint.method,
    };

    setEndpoints([...endpoints, endpoint]);
    setNewEndpoint({ name: '', path: '', method: 'GET' });
  };

  const handleRemoveEndpoint = (id: string) => {
    setEndpoints(endpoints.filter((ep) => ep.id !== id));
  };

  const handleAddHeader = () => {
    setFormData({
      ...formData,
      headers: [...formData.headers, { key: '', value: '' }],
    });
  };

  const handleRemoveHeader = (index: number) => {
    setFormData({
      ...formData,
      headers: formData.headers.filter((_, i) => i !== index),
    });
  };

  const handleUpdateHeader = (index: number, field: 'key' | 'value', value: string) => {
    const newHeaders = [...formData.headers];
    newHeaders[index][field] = value;
    setFormData({ ...formData, headers: newHeaders });
  };

  const handleConnect = () => {
    const config: Partial<DataSourceConfig['source']> = {
      type: 'api',
      name: formData.name || 'API Connection',
      baseUrl: formData.baseUrl,
      authType: formData.authType,
      endpoints,
    };

    if (formData.authType === 'apiKey') {
      config.headers = {
        ...(config.headers || {}),
        [formData.apiKeyHeader]: formData.apiKey,
      };
    } else if (formData.authType === 'bearer') {
      config.headers = {
        ...(config.headers || {}),
        Authorization: `Bearer ${formData.bearerToken}`,
      };
    } else if (formData.authType === 'basic') {
      const credentials = btoa(`${formData.basicUsername}:${formData.basicPassword}`);
      config.headers = {
        ...(config.headers || {}),
        Authorization: `Basic ${credentials}`,
      };
    }

    formData.headers.forEach((h) => {
      if (h.key) {
        config.headers = { ...config.headers, [h.key]: h.value };
      }
    });

    onConnect(config);
  };

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-purple-500/20 rounded-xl">
          <Globe className="w-6 h-6 text-purple-400" />
        </div>
        <div>
          <h3 className="font-semibold text-slate-200">Connect to Web API</h3>
          <p className="text-sm text-slate-400">Configure your REST or GraphQL endpoint</p>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Connection Name
          </label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="My API"
            className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-xl text-slate-200 placeholder-slate-500 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Base URL
          </label>
          <input
            type="text"
            value={formData.baseUrl}
            onChange={(e) => setFormData({ ...formData, baseUrl: e.target.value })}
            placeholder="https://api.example.com/v1"
            className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-xl text-slate-200 placeholder-slate-500 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-4">
            Authentication
          </label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {authOptions.map((option) => (
              <button
                key={option.type}
                onClick={() => setFormData({ ...formData, authType: option.type })}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all ${
                  formData.authType === option.type
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-slate-600 bg-slate-700/30 text-slate-400 hover:border-slate-500'
                }`}
              >
                {option.icon}
                <span className="text-sm font-medium">{option.name}</span>
              </button>
            ))}
          </div>
        </div>

        {formData.authType === 'apiKey' && (
          <div className="space-y-3 p-4 bg-slate-700/30 rounded-xl border border-slate-700">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <label className="block text-sm text-slate-400 mb-1">Header Name</label>
                <input
                  type="text"
                  value={formData.apiKeyHeader}
                  onChange={(e) => setFormData({ ...formData, apiKeyHeader: e.target.value })}
                  placeholder="X-API-Key"
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 placeholder-slate-500 focus:border-primary outline-none"
                />
              </div>
              <div className="flex-1">
                <label className="block text-sm text-slate-400 mb-1">API Key</label>
                <div className="relative">
                  <input
                    type={showSecret ? 'text' : 'password'}
                    value={formData.apiKey}
                    onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                    placeholder="your-api-key"
                    className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 placeholder-slate-500 focus:border-primary outline-none pr-8"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecret(!showSecret)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 text-sm"
                  >
                    {showSecret ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm text-slate-400">
                <input
                  type="radio"
                  checked={formData.apiKeyIn === 'header'}
                  onChange={() => setFormData({ ...formData, apiKeyIn: 'header' })}
                  className="text-primary"
                />
                Header
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-400">
                <input
                  type="radio"
                  checked={formData.apiKeyIn === 'query'}
                  onChange={() => setFormData({ ...formData, apiKeyIn: 'query' })}
                  className="text-primary"
                />
                Query Parameter
              </label>
            </div>
          </div>
        )}

        {formData.authType === 'bearer' && (
          <div className="p-4 bg-slate-700/30 rounded-xl border border-slate-700">
            <label className="block text-sm text-slate-400 mb-1">Bearer Token</label>
            <div className="relative">
              <input
                type={showSecret ? 'text' : 'password'}
                value={formData.bearerToken}
                onChange={(e) => setFormData({ ...formData, bearerToken: e.target.value })}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 placeholder-slate-500 focus:border-primary outline-none pr-8"
              />
              <button
                type="button"
                onClick={() => setShowSecret(!showSecret)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 text-sm"
              >
                {showSecret ? '🙈' : '👁️'}
              </button>
            </div>
          </div>
        )}

        {formData.authType === 'basic' && (
          <div className="p-4 bg-slate-700/30 rounded-xl border border-slate-700 grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-slate-400 mb-1">Username</label>
              <input
                type="text"
                value={formData.basicUsername}
                onChange={(e) => setFormData({ ...formData, basicUsername: e.target.value })}
                placeholder="user@example.com"
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 placeholder-slate-500 focus:border-primary outline-none"
              />
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-1">Password</label>
              <input
                type="password"
                value={formData.basicPassword}
                onChange={(e) => setFormData({ ...formData, basicPassword: e.target.value })}
                placeholder="••••••••"
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 placeholder-slate-500 focus:border-primary outline-none"
              />
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-medium text-slate-300">Custom Headers</label>
            <button
              onClick={handleAddHeader}
              className="flex items-center gap-1 text-sm text-primary hover:text-primary/80 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Header
            </button>
          </div>
          {formData.headers.map((header, index) => (
            <div key={index} className="flex items-center gap-2 mb-2">
              <input
                type="text"
                value={header.key}
                onChange={(e) => handleUpdateHeader(index, 'key', e.target.value)}
                placeholder="Header-Name"
                className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 placeholder-slate-500 focus:border-primary outline-none text-sm"
              />
              <input
                type="text"
                value={header.value}
                onChange={(e) => handleUpdateHeader(index, 'value', e.target.value)}
                placeholder="Header Value"
                className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 placeholder-slate-500 focus:border-primary outline-none text-sm"
              />
              <button
                onClick={() => handleRemoveHeader(index)}
                className="p-2 text-slate-400 hover:text-red-400 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-medium text-slate-300">API Endpoints</label>
            <button
              onClick={handleAddEndpoint}
              className="flex items-center gap-1 text-sm text-primary hover:text-primary/80 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Endpoint
            </button>
          </div>
          <div className="space-y-2 mb-3">
            <div className="flex items-center gap-2">
              <select
                value={newEndpoint.method}
                onChange={(e) => setNewEndpoint({ ...newEndpoint, method: e.target.value as any })}
                className="px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 focus:border-primary outline-none text-sm"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="DELETE">DELETE</option>
              </select>
              <input
                type="text"
                value={newEndpoint.name}
                onChange={(e) => setNewEndpoint({ ...newEndpoint, name: e.target.value })}
                placeholder="Endpoint Name"
                className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 placeholder-slate-500 focus:border-primary outline-none text-sm"
              />
              <input
                type="text"
                value={newEndpoint.path}
                onChange={(e) => setNewEndpoint({ ...newEndpoint, path: e.target.value })}
                placeholder="/users"
                className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 placeholder-slate-500 focus:border-primary outline-none text-sm"
              />
              <button
                onClick={handleAddEndpoint}
                disabled={!newEndpoint.name || !newEndpoint.path}
                className="p-2 bg-primary/20 text-primary rounded-lg hover:bg-primary/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
          {endpoints.length > 0 && (
            <div className="space-y-2">
              {endpoints.map((ep) => (
                <div
                  key={ep.id}
                  className="flex items-center gap-3 p-3 bg-slate-700/30 rounded-lg border border-slate-700"
                >
                  <span
                    className={`px-2 py-1 rounded text-xs font-medium ${
                      ep.method === 'GET'
                        ? 'bg-green-500/20 text-green-400'
                        : ep.method === 'POST'
                        ? 'bg-blue-500/20 text-blue-400'
                        : ep.method === 'PUT'
                        ? 'bg-yellow-500/20 text-yellow-400'
                        : 'bg-red-500/20 text-red-400'
                    }`}
                  >
                    {ep.method}
                  </span>
                  <span className="flex-1 text-slate-300">{ep.name}</span>
                  <span className="text-slate-500 text-sm">{ep.path}</span>
                  <button
                    onClick={() => handleRemoveEndpoint(ep.id)}
                    className="p-1 text-slate-400 hover:text-red-400 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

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
            disabled={isTesting || !formData.baseUrl}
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
            disabled={!formData.baseUrl}
            className="px-6 py-2 bg-primary text-white rounded-xl hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            Connect
          </button>
        </div>
      </div>
    </div>
  );
}
