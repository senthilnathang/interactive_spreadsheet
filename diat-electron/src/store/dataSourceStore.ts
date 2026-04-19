import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DataSourceConfig, DataSource, SavedQuery, SavedChart, SavedDashboard, UserPreferences } from '@/types/datasource.types';

interface DataSourceState {
  dataSources: DataSourceConfig[];
  activeDataSourceId: string | null;
  savedQueries: SavedQuery[];
  savedCharts: SavedChart[];
  savedDashboards: SavedDashboard[];
  userPreferences: UserPreferences;
  dataLoaded: boolean;
  
  // Data source actions
  addDataSource: (source: DataSourceConfig) => void;
  updateDataSource: (id: string, updates: Partial<DataSourceConfig>) => void;
  removeDataSource: (id: string) => void;
  setActiveDataSource: (id: string | null) => void;
  setDataLoaded: (loaded: boolean) => void;
  resetDataLoaded: () => void;
  
  // Query actions
  addSavedQuery: (query: SavedQuery) => void;
  updateSavedQuery: (id: string, updates: Partial<SavedQuery>) => void;
  removeSavedQuery: (id: string) => void;
  
  // Chart actions
  addSavedChart: (chart: SavedChart) => void;
  updateSavedChart: (id: string, updates: Partial<SavedChart>) => void;
  removeSavedChart: (id: string) => void;
  
  // Dashboard actions
  addSavedDashboard: (dashboard: SavedDashboard) => void;
  updateSavedDashboard: (id: string, updates: Partial<SavedDashboard>) => void;
  removeSavedDashboard: (id: string) => void;
  
  // Preferences
  updatePreferences: (updates: Partial<UserPreferences>) => void;
  
  // Helpers
  getActiveDataSource: () => DataSourceConfig | null;
  getDataSourceById: (id: string) => DataSourceConfig | null;
}

export const useDataSourceStore = create<DataSourceState>()(
  persist(
    (set, get) => ({
      dataSources: [],
      activeDataSourceId: null,
      savedQueries: [],
      savedCharts: [],
      savedDashboards: [],
      dataLoaded: false,
      userPreferences: {
        theme: 'dark',
        autoRefresh: false,
        refreshInterval: 300,
      },

      addDataSource: (source) => {
        console.log('[Store] addDataSource called, setting dataLoaded: true');
        set((state) => ({
          dataSources: [...state.dataSources, source],
          activeDataSourceId: source.id,
          dataLoaded: true,
        }));
        console.log('[Store] New state:', get());
      },

      setDataLoaded: (loaded) => {
        console.log('[Store] setDataLoaded:', loaded);
        set({ dataLoaded: loaded });
      },

      resetDataLoaded: () => set({ dataLoaded: false, activeDataSourceId: null }),

      updateDataSource: (id, updates) => set((state) => ({
        dataSources: state.dataSources.map((ds) =>
          ds.id === id ? { ...ds, ...updates, updatedAt: Date.now() } : ds
        ),
      })),

      removeDataSource: (id) => set((state) => {
        const newDataSources = state.dataSources.filter((ds) => ds.id !== id);
        const newActiveId = state.activeDataSourceId === id
          ? (newDataSources[0]?.id || null)
          : state.activeDataSourceId;
        
        return {
          dataSources: newDataSources,
          activeDataSourceId: newActiveId,
          savedQueries: state.savedQueries.filter((q) => q.dataSourceId !== id),
          savedCharts: state.savedCharts.filter((c) => c.dataSourceId !== id),
          savedDashboards: state.savedDashboards.filter((d) => d.dataSourceId !== id),
        };
      }),

      setActiveDataSource: (id) => set({ activeDataSourceId: id }),

      addSavedQuery: (query) => set((state) => ({
        savedQueries: [...state.savedQueries, query],
      })),

      updateSavedQuery: (id, updates) => set((state) => ({
        savedQueries: state.savedQueries.map((q) =>
          q.id === id ? { ...q, ...updates, updatedAt: Date.now() } : q
        ),
      })),

      removeSavedQuery: (id) => set((state) => ({
        savedQueries: state.savedQueries.filter((q) => q.id !== id),
      })),

      addSavedChart: (chart) => set((state) => ({
        savedCharts: [...state.savedCharts, chart],
      })),

      updateSavedChart: (id, updates) => set((state) => ({
        savedCharts: state.savedCharts.map((c) =>
          c.id === id ? { ...c, ...updates, updatedAt: Date.now() } : c
        ),
      })),

      removeSavedChart: (id) => set((state) => ({
        savedCharts: state.savedCharts.filter((c) => c.id !== id),
      })),

      addSavedDashboard: (dashboard) => set((state) => ({
        savedDashboards: [...state.savedDashboards, dashboard],
      })),

      updateSavedDashboard: (id, updates) => set((state) => ({
        savedDashboards: state.savedDashboards.map((d) =>
          d.id === id ? { ...d, ...updates, updatedAt: Date.now() } : d
        ),
      })),

      removeSavedDashboard: (id) => set((state) => ({
        savedDashboards: state.savedDashboards.filter((d) => d.id !== id),
      })),

      updatePreferences: (updates) => set((state) => ({
        userPreferences: { ...state.userPreferences, ...updates },
      })),

      getActiveDataSource: () => {
        const state = get();
        return state.dataSources.find((ds) => ds.id === state.activeDataSourceId) || null;
      },

      getDataSourceById: (id) => {
        return get().dataSources.find((ds) => ds.id === id) || null;
      },
    }),
    {
      name: 'diat-data-sources',
      partialize: (state) => ({
        dataSources: state.dataSources,
        savedQueries: state.savedQueries,
        savedCharts: state.savedCharts,
        savedDashboards: state.savedDashboards,
        userPreferences: state.userPreferences,
      }),
    }
  )
);
