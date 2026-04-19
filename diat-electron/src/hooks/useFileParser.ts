import { useState, useCallback } from 'react';
import { useFileStore } from '@/store/fileStore';
import type { ParsedFile } from '@/types/file.types';
import type { ColumnSchema } from '@/context/DataModelContext';

declare global {
  interface Window {
    electronAPI: {
      openFileDialog: () => Promise<{ canceled: boolean; filePaths: string[] }>;
      readFile: (path: string) => Promise<{
        data: number[];
        name: string;
        path: string;
        size: number;
        lastModified: number;
      }>;
      saveExport: (options: { defaultPath?: string; filters?: { name: string; extensions: string[] }[] }) => Promise<{ canceled: boolean; filePath: string }>;
      writeFile: (path: string, data: string | number[]) => Promise<void>;
      storeGet: (key: string) => Promise<unknown>;
      storeSet: (key: string, value: unknown) => Promise<void>;
      printPDF: () => Promise<Buffer>;
      onFileFromCLI: (callback: (path: string) => void) => void;
      platform: string;
      minimizeWindow: () => void;
      maximizeWindow: () => void;
      closeWindow: () => void;
      isMaximized: () => Promise<boolean>;
      onMaximizeChange: (callback: (maximized: boolean) => void) => void;
      openExternal: (url: string) => void;
      getAppVersion: () => Promise<string>;
      database?: {
        connect: (config: Record<string, unknown>) => Promise<{ success: boolean; message?: string }>;
        disconnect: () => Promise<void>;
        execute: (query: string) => Promise<{ columns: string[]; rows: Record<string, unknown>[]; rowCount: number; cached: boolean }>;
        getTables: () => Promise<{ name: string; schema?: string; columns: ColumnSchema[]; rowCount?: number }[]>;
        getSchema: (tableName: string) => Promise<ColumnSchema[]>;
        testConnection: (config: Record<string, unknown>) => Promise<{ success: boolean; message: string }>;
      };
    };
  }
}

export function useFileParser() {
  const { setCurrentFile, setLoading, setError, clearFile } = useFileStore();
  const [progress, setProgress] = useState(0);

  const parseFileFromPath = useCallback(async (filePath: string): Promise<ParsedFile | null> => {
    try {
      setLoading(true);
      setError(null);
      setProgress(10);
      
      const fileData = await window.electronAPI.readFile(filePath);
      setProgress(30);
      
      const buffer = new Uint8Array(fileData.data).buffer;
      
      const { parseFileWithMeta } = await import('@/lib/parser');
      setProgress(50);
      
      const parsedFile = parseFileWithMeta(
        buffer,
        fileData.name,
        fileData.path,
        fileData.size,
        fileData.lastModified
      );
      setProgress(80);
      
      setCurrentFile(parsedFile);
      setProgress(100);
      
      const recentFiles = await window.electronAPI.storeGet('recentFiles') as string[] || [];
      const updatedRecent = [filePath, ...recentFiles.filter(f => f !== filePath)].slice(0, 10);
      await window.electronAPI.storeSet('recentFiles', updatedRecent);
      
      return parsedFile;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to parse file';
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, [setCurrentFile, setLoading, setError]);

  const openFileDialog = useCallback(async (): Promise<ParsedFile | null> => {
    try {
      const result = await window.electronAPI.openFileDialog();
      
      if (result.canceled || result.filePaths.length === 0) {
        return null;
      }
      
      return parseFileFromPath(result.filePaths[0]);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to open file dialog';
      setError(message);
      return null;
    }
  }, [parseFileFromPath, setError]);

  const handleDrop = useCallback(async (file: File): Promise<ParsedFile | null> => {
    try {
      setLoading(true);
      setError(null);
      setProgress(10);
      
      const buffer = await file.arrayBuffer();
      setProgress(30);
      
      const { parseFileWithMeta } = await import('@/lib/parser');
      setProgress(50);
      
      const parsedFile = parseFileWithMeta(
        buffer,
        file.name,
        '',
        file.size,
        file.lastModified
      );
      setProgress(80);
      
      setCurrentFile(parsedFile);
      setProgress(100);
      
      return parsedFile;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to handle dropped file';
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, [setCurrentFile, setLoading, setError]);

  const loadRecentFile = useCallback(async (filePath: string): Promise<ParsedFile | null> => {
    return parseFileFromPath(filePath);
  }, [parseFileFromPath]);

  return {
    openFileDialog,
    parseFileFromPath,
    handleDrop,
    loadRecentFile,
    clearFile,
    progress,
  };
}
