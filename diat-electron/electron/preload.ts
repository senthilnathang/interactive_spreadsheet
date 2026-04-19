import { contextBridge, ipcRenderer } from 'electron';

export interface ElectronAPI {
  openFileDialog: () => Promise<{ canceled: boolean; filePaths: string[] }>;
  readFile: (path: string) => Promise<{
    data: number[];
    name: string;
    path: string;
    size: number;
    lastModified: number;
  }>;
  saveExport: (options?: {
    defaultPath?: string;
    filters?: { name: string; extensions: string[] }[];
  }) => Promise<{ canceled: boolean; filePath: string }>;
  writeFile: (path: string, data: string | number[]) => Promise<void>;
  storeGet: (key: string) => Promise<unknown>;
  storeSet: (key: string, value: unknown) => Promise<void>;
  printPDF: () => Promise<number[]>;
  onFileFromCLI: (callback: (path: string) => void) => void;
  platform: string;
  minimizeWindow: () => void;
  maximizeWindow: () => void;
  closeWindow: () => void;
  isMaximized: () => Promise<boolean>;
  onMaximizeChange: (callback: (maximized: boolean) => void) => void;
  openExternal: (url: string) => void;
}

const electronAPI: ElectronAPI = {
  openFileDialog: () => ipcRenderer.invoke('file:open-dialog'),
  readFile: (path: string) => ipcRenderer.invoke('file:read', path),
  saveExport: (options) => ipcRenderer.invoke('export:save-dialog', options),
  writeFile: (path: string, data: string | number[]) =>
    ipcRenderer.invoke('export:write-file', path, data),
  storeGet: (key: string) => ipcRenderer.invoke('store:get', key),
  storeSet: (key: string, value: unknown) => ipcRenderer.invoke('store:set', key, value),
  printPDF: () => ipcRenderer.invoke('print:pdf'),
  onFileFromCLI: (callback: (path: string) => void) => {
    ipcRenderer.on('file:from-cli', (_event, path) => callback(path));
  },
  platform: process.platform,
  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  maximizeWindow: () => ipcRenderer.send('window:maximize'),
  closeWindow: () => ipcRenderer.send('window:close'),
  isMaximized: () => ipcRenderer.invoke('window:is-maximized'),
  onMaximizeChange: (callback: (maximized: boolean) => void) => {
    ipcRenderer.on('maximize-change', (_event, maximized) => callback(maximized));
  },
  openExternal: (url: string) => ipcRenderer.send('shell:open-external', url),
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);
