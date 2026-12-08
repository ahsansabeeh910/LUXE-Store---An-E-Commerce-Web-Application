import { create } from 'zustand';

export interface ToastMessage {
  id: string;
  title: string;
  variant: 'success' | 'error' | 'info';
}

export interface RecentlyViewedItem {
  id: string;
  slug: string;
  name: string;
  brand: string;
  price: number;
  imageUrl: string;
}

interface UiState {
  cartOpen: boolean;
  mobileNavOpen: boolean;
  theme: 'dark' | 'light';
  toasts: ToastMessage[];
  recentlyViewed: RecentlyViewedItem[];
  openCart: () => void;
  closeCart: () => void;
  toggleMobileNav: (open?: boolean) => void;
  toggleTheme: () => void;
  initTheme: () => void;
  addToast: (title: string, variant?: ToastMessage['variant']) => void;
  removeToast: (id: string) => void;
  trackRecentlyViewed: (item: RecentlyViewedItem) => void;
}

const THEME_KEY = 'luxe_theme';
const RECENT_KEY = 'luxe_recently_viewed';

function loadRecentlyViewed(): RecentlyViewedItem[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? (JSON.parse(raw) as RecentlyViewedItem[]) : [];
  } catch {
    return [];
  }
}

export const useUiStore = create<UiState>((set, get) => ({
  cartOpen: false,
  mobileNavOpen: false,
  theme: 'dark',
  toasts: [],
  recentlyViewed: loadRecentlyViewed(),

  openCart: () => set({ cartOpen: true }),
  closeCart: () => set({ cartOpen: false }),
  toggleMobileNav: (open) =>
    set((s) => ({ mobileNavOpen: typeof open === 'boolean' ? open : !s.mobileNavOpen })),

  initTheme: () => {
    const saved = (localStorage.getItem(THEME_KEY) as 'dark' | 'light' | null) || 'dark';
    document.documentElement.classList.toggle('light', saved === 'light');
    document.documentElement.classList.toggle('dark', saved === 'dark');
    set({ theme: saved });
  },

  toggleTheme: () => {
    const next = get().theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next);
    document.documentElement.classList.toggle('light', next === 'light');
    document.documentElement.classList.toggle('dark', next === 'dark');
    set({ theme: next });
  },

  addToast: (title, variant = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, title, variant }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3400);
  },

  removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  trackRecentlyViewed: (item) => {
    const filtered = get().recentlyViewed.filter((r) => r.id !== item.id);
    const updated = [item, ...filtered].slice(0, 8);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage quota
    }
    set({ recentlyViewed: updated });
  }
}));
