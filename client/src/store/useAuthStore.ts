import { create } from 'zustand';
import type { User } from '../types';
import { authApi, cartApi } from '../api/endpoints';
import { getOrCreateCartSession, setApiAccessToken } from '../api/client';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  initialized: boolean;
  setSession: (user: User, accessToken: string) => void;
  setUser: (user: User) => void;
  clearSession: () => void;
  hydrate: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  initialized: false,

  setSession: (user, accessToken) => {
    setApiAccessToken(accessToken);
    set({ user, accessToken, initialized: true });
    // Merge guest cart into authenticated user cart seamlessly
    void cartApi.merge(getOrCreateCartSession()).catch(() => {});
  },

  setUser: (user) => set({ user }),

  clearSession: () => {
    setApiAccessToken(null);
    set({ user: null, accessToken: null, initialized: true });
  },

  hydrate: async () => {
    try {
      const data = await authApi.refresh();
      setApiAccessToken(data.accessToken);
      set({ user: data.user, accessToken: data.accessToken, initialized: true });
    } catch {
      setApiAccessToken(null);
      set({ user: null, accessToken: null, initialized: true });
    }
  },

  logout: async () => {
    try {
      await authApi.logout();
    } finally {
      setApiAccessToken(null);
      set({ user: null, accessToken: null, initialized: true });
    }
  }
}));
