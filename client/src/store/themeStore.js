import { create } from 'zustand';

const storedTheme = typeof window !== 'undefined' ? localStorage.getItem('machinex_theme') : null;

export const useThemeStore = create((set) => ({
  dark: storedTheme === 'dark',
  toggle: () =>
    set((s) => {
      const next = !s.dark;
      if (typeof window !== 'undefined') {
        localStorage.setItem('machinex_theme', next ? 'dark' : 'light');
      }
      return { dark: next };
    }),
}));

