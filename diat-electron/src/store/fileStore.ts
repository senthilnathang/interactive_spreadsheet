import { create } from 'zustand';
import type { ParsedFile, FileMetadata, ParsedSheet } from '@/types/file.types';

interface FileState {
  currentFile: ParsedFile | null;
  selectedSheet: string;
  loading: boolean;
  error: string | null;
  
  setCurrentFile: (file: ParsedFile) => void;
  setSelectedSheet: (sheetName: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearFile: () => void;
  getSelectedSheetData: () => ParsedSheet | null;
}

export const useFileStore = create<FileState>((set, get) => ({
  currentFile: null,
  selectedSheet: '',
  loading: false,
  error: null,
  
  setCurrentFile: (file) => {
    const defaultSheet = file.metadata.sheets[0] || '';
    set({ 
      currentFile: file, 
      selectedSheet: defaultSheet,
      error: null 
    });
  },
  
  setSelectedSheet: (sheetName) => set({ selectedSheet: sheetName }),
  
  setLoading: (loading) => set({ loading }),
  
  setError: (error) => set({ error }),
  
  clearFile: () => set({ 
    currentFile: null, 
    selectedSheet: '',
    error: null 
  }),
  
  getSelectedSheetData: () => {
    const { currentFile, selectedSheet } = get();
    if (!currentFile) return null;
    return currentFile.sheets.find(s => s.name === selectedSheet) || currentFile.sheets[0] || null;
  },
}));
