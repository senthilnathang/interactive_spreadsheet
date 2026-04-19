import { create } from 'zustand';

type Theme = 'light' | 'dark' | 'system';

interface UIState {
  activeTab: string;
  sidebarCollapsed: boolean;
  theme: Theme;
  settingsOpen: boolean;
  exportModalOpen: boolean;
  
  setActiveTab: (tab: string) => void;
  toggleSidebar: () => void;
  setTheme: (theme: Theme) => void;
  setSettingsOpen: (open: boolean) => void;
  setExportModalOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  activeTab: 'welcome',
  sidebarCollapsed: false,
  theme: 'dark',
  settingsOpen: false,
  exportModalOpen: false,
  
  setActiveTab: (tab) => set({ activeTab: tab }),
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setTheme: (theme) => set({ theme }),
  setSettingsOpen: (open) => set({ settingsOpen: open }),
  setExportModalOpen: (open) => set({ exportModalOpen: open }),
}));
