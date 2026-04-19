import { create } from 'zustand';
import type { SummaryStats, ColumnStats, QualityReport, CorrelationMatrix } from '@/types/analytics.types';

interface AnalyticsState {
  summaryStats: SummaryStats | null;
  columnStats: Record<string, ColumnStats>;
  qualityReport: QualityReport | null;
  correlationMatrix: CorrelationMatrix | null;
  isComputing: boolean;
  error: string | null;
  selectedColumn: string | null;

  setSummaryStats: (stats: SummaryStats) => void;
  setColumnStats: (stats: Record<string, ColumnStats>) => void;
  setQualityReport: (report: QualityReport) => void;
  setCorrelationMatrix: (matrix: CorrelationMatrix) => void;
  setIsComputing: (computing: boolean) => void;
  setError: (error: string | null) => void;
  setSelectedColumn: (column: string | null) => void;
  clearAnalytics: () => void;
}

export const useAnalyticsStore = create<AnalyticsState>((set) => ({
  summaryStats: null,
  columnStats: {},
  qualityReport: null,
  correlationMatrix: null,
  isComputing: false,
  error: null,
  selectedColumn: null,

  setSummaryStats: (stats) => set({ summaryStats: stats }),
  setColumnStats: (stats) => set({ columnStats: stats }),
  setQualityReport: (report) => set({ qualityReport: report }),
  setCorrelationMatrix: (matrix) => set({ correlationMatrix: matrix }),
  setIsComputing: (computing) => set({ isComputing: computing }),
  setError: (error) => set({ error }),
  setSelectedColumn: (column) => set({ selectedColumn: column }),
  clearAnalytics: () =>
    set({
      summaryStats: null,
      columnStats: {},
      qualityReport: null,
      correlationMatrix: null,
      isComputing: false,
      error: null,
      selectedColumn: null,
    }),
}));
