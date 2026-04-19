import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, AuthState, Team, ShareLink } from '@/types/datasource.types';

interface AuthStore extends AuthState {
  login: (email: string, password: string) => Promise<boolean>;
  signup: (email: string, password: string, name: string) => Promise<boolean>;
  logout: () => void;
  updateProfile: (updates: Partial<User>) => void;
  teams: Team[];
  shareLinks: ShareLink[];
  addTeam: (team: Team) => void;
  removeTeam: (teamId: string) => void;
  createShareLink: (link: Omit<ShareLink, 'id' | 'token' | 'createdAt'>) => string;
  revokeShareLink: (linkId: string) => void;
}

const DEMO_USERS: User[] = [
  {
    id: 'demo-user-1',
    email: 'demo@example.com',
    name: 'Demo User',
    role: 'editor',
    createdAt: Date.now() - 30 * 24 * 60 * 60 * 1000,
    lastLogin: Date.now(),
  },
];

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      teams: [],
      shareLinks: [],

      login: async (email: string, _password: string) => {
        set({ isLoading: true });
        
        await new Promise(resolve => setTimeout(resolve, 800));

        const existingUser = DEMO_USERS.find(u => u.email === email);
        const user = existingUser || {
          id: Math.random().toString(36).substring(2, 15),
          email,
          name: email.split('@')[0],
          role: 'viewer' as const,
          createdAt: Date.now(),
          lastLogin: Date.now(),
        };

        set({
          user: { ...user, lastLogin: Date.now() },
          isAuthenticated: true,
          isLoading: false,
        });

        return true;
      },

      signup: async (email: string, _password: string, name: string) => {
        set({ isLoading: true });
        
        await new Promise(resolve => setTimeout(resolve, 1000));

        const user: User = {
          id: Math.random().toString(36).substring(2, 15),
          email,
          name,
          role: 'viewer',
          createdAt: Date.now(),
          lastLogin: Date.now(),
        };

        set({
          user,
          isAuthenticated: true,
          isLoading: false,
        });

        return true;
      },

      logout: () => {
        set({
          user: null,
          isAuthenticated: false,
        });
      },

      updateProfile: (updates) => {
        const { user } = get();
        if (user) {
          set({ user: { ...user, ...updates } });
        }
      },

      addTeam: (team) => {
        set(state => ({ teams: [...state.teams, team] }));
      },

      removeTeam: (teamId) => {
        set(state => ({ teams: state.teams.filter(t => t.id !== teamId) }));
      },

      createShareLink: (linkData) => {
        const linkId = Math.random().toString(36).substring(2, 15);
        const token = Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
        
        const shareLink: ShareLink = {
          ...linkData,
          id: linkId,
          token,
          createdAt: Date.now(),
        };

        set(state => ({ shareLinks: [...state.shareLinks, shareLink] }));
        return token;
      },

      revokeShareLink: (linkId) => {
        set(state => ({
          shareLinks: state.shareLinks.filter(l => l.id !== linkId),
        }));
      },
    }),
    {
      name: 'diat-auth',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        teams: state.teams,
        shareLinks: state.shareLinks,
      }),
    }
  )
);
