import { useState, useEffect, useCallback } from 'react';
import {
  Settings,
  Sun,
  Moon,
  Monitor,
  Trash2,
  Info,
  FolderOpen,
  Calendar,
  Hash,
  X,
} from 'lucide-react';
import { useUIStore } from '@/store/uiStore';

type Theme = 'light' | 'dark' | 'system';
type DateFormat = 'ISO' | 'US' | 'EU';
type NumberFormat = 'dot' | 'comma';

interface SettingsData {
  theme: Theme;
  defaultExportPath: string;
  largeFileThreshold: number;
  dateFormat: DateFormat;
  numberFormat: NumberFormat;
}

export function SettingsPanel() {
  const { theme, setTheme } = useUIStore();
  const [settings, setSettings] = useState<SettingsData>({
    theme: 'dark',
    defaultExportPath: '',
    largeFileThreshold: 50,
    dateFormat: 'ISO',
    numberFormat: 'dot',
  });
  const [recentFiles, setRecentFiles] = useState<string[]>([]);

  useEffect(() => {
    const loadSettings = async () => {
      if (window.electronAPI) {
        const savedTheme = await window.electronAPI.storeGet('theme') as Theme | undefined;
        const savedExportPath = await window.electronAPI.storeGet('defaultExportPath') as string | undefined;
        const savedThreshold = await window.electronAPI.storeGet('largeFileThreshold') as number | undefined;
        const savedDateFormat = await window.electronAPI.storeGet('dateFormat') as DateFormat | undefined;
        const savedNumberFormat = await window.electronAPI.storeGet('numberFormat') as NumberFormat | undefined;
        const savedRecentFiles = await window.electronAPI.storeGet('recentFiles') as string[] | undefined;

        setSettings({
          theme: savedTheme || 'dark',
          defaultExportPath: savedExportPath || '',
          largeFileThreshold: savedThreshold || 50,
          dateFormat: savedDateFormat || 'ISO',
          numberFormat: savedNumberFormat || 'dot',
        });
        setRecentFiles(savedRecentFiles || []);
        setTheme(savedTheme || 'dark');
      }
    };
    loadSettings();
  }, [setTheme]);

  const updateSetting = useCallback(async <K extends keyof SettingsData>(
    key: K,
    value: SettingsData[K]
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    if (window.electronAPI) {
      await window.electronAPI.storeSet(key, value);
      if (key === 'theme') {
        setTheme(value as Theme);
      }
    }
  }, [setTheme]);

  const clearRecentFiles = useCallback(async () => {
    setRecentFiles([]);
    if (window.electronAPI) {
      await window.electronAPI.storeSet('recentFiles', []);
    }
  }, []);

  const applyTheme = useCallback((newTheme: Theme) => {
    updateSetting('theme', newTheme);
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (newTheme === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (prefersDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }, [updateSetting]);

  return (
    <div className="flex flex-col h-full p-6 overflow-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2">Settings</h2>
        <p className="text-muted-foreground">
          Configure application preferences and behavior
        </p>
      </div>

      <div className="space-y-6 max-w-2xl">
        <div className="bg-card border rounded-lg p-4">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Appearance
          </h3>
          <div className="space-y-3">
            <label className="text-sm font-medium">Theme</label>
            <div className="flex gap-2">
              {[
                { value: 'light' as Theme, icon: Sun, label: 'Light' },
                { value: 'dark' as Theme, icon: Moon, label: 'Dark' },
                { value: 'system' as Theme, icon: Monitor, label: 'System' },
              ].map(({ value, icon: Icon, label }) => (
                <button
                  key={value}
                  onClick={() => applyTheme(value)}
                  className={`
                    flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors
                    ${settings.theme === value
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border hover:border-primary/50'
                    }
                  `}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-card border rounded-lg p-4">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <FolderOpen className="w-5 h-5" />
            Export Settings
          </h3>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium block mb-2">
                Default Export Folder
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={settings.defaultExportPath}
                  onChange={(e) => updateSetting('defaultExportPath', e.target.value)}
                  placeholder="Default export location..."
                  className="flex-1 px-3 py-2 text-sm bg-background border rounded-lg"
                />
                <button className="px-4 py-2 text-sm bg-muted hover:bg-muted/80 rounded-lg transition-colors">
                  Browse
                </button>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium block mb-2">
                Large File Threshold (MB)
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="10"
                  max="200"
                  value={settings.largeFileThreshold}
                  onChange={(e) => updateSetting('largeFileThreshold', Number(e.target.value))}
                  className="flex-1"
                />
                <span className="text-sm font-medium w-16 text-right">
                  {settings.largeFileThreshold} MB
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Files larger than this will use chunked processing
              </p>
            </div>
          </div>
        </div>

        <div className="bg-card border rounded-lg p-4">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Regional Settings
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium block mb-2">Date Format</label>
              <select
                value={settings.dateFormat}
                onChange={(e) => updateSetting('dateFormat', e.target.value as DateFormat)}
                className="w-full px-3 py-2 text-sm bg-background border rounded-lg"
              >
                <option value="ISO">ISO (YYYY-MM-DD)</option>
                <option value="US">US (MM/DD/YYYY)</option>
                <option value="EU">EU (DD/MM/YYYY)</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium block mb-2">
                Number Format
              </label>
              <select
                value={settings.numberFormat}
                onChange={(e) => updateSetting('numberFormat', e.target.value as NumberFormat)}
                className="w-full px-3 py-2 text-sm bg-background border rounded-lg"
              >
                <option value="dot">1,234.56 (dot decimal)</option>
                <option value="comma">1.234,56 (comma decimal)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="bg-card border rounded-lg p-4">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Hash className="w-5 h-5" />
            Recent Files
          </h3>
          <div className="space-y-2">
            {recentFiles.length > 0 ? (
              <>
                <div className="max-h-40 overflow-auto space-y-1">
                  {recentFiles.map((file, i) => (
                    <div
                      key={i}
                      className="text-sm px-3 py-2 bg-muted/50 rounded truncate"
                    >
                      {file}
                    </div>
                  ))}
                </div>
                <button
                  onClick={clearRecentFiles}
                  className="flex items-center gap-2 text-sm text-destructive hover:text-destructive/80 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  Clear Recent Files
                </button>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No recent files</p>
            )}
          </div>
        </div>

        <div className="bg-card border rounded-lg p-4">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Info className="w-5 h-5" />
            About
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Application</span>
              <span className="font-medium">DataInsight Analytics Tool</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Version</span>
              <span className="font-medium">1.0.0</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Platform</span>
              <span className="font-medium capitalize">
                {window.electronAPI?.platform || 'Unknown'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Electron</span>
              <span className="font-medium">v28+</span>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t">
            <p className="text-xs text-muted-foreground">
              Built with Electron, React, TypeScript, and TailwindCSS
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
