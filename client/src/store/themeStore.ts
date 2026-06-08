import { create } from 'zustand';

interface ThemeState {
  isDark: boolean;
  toggle: () => void;
  init: () => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  isDark: false,

  toggle: () => {
    const isDark = !get().isDark;
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('maven_theme', isDark ? 'dark' : 'light');
    set({ isDark });
  },

  init: () => {
    const saved = localStorage.getItem('maven_theme');
    const isDark = saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', isDark);
    set({ isDark });
  },
}));
