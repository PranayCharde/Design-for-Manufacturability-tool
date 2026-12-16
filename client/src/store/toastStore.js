import { create } from 'zustand';

let nextId = 1;

export const useToastStore = create((set) => ({
  toasts: [],
  push: ({ title, description = '', variant = 'info', duration = 4500 }) => {
    const id = nextId++;
    set((s) => ({ toasts: [...s.toasts, { id, title, description, variant }] }));
    if (duration > 0) {
      setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
      }, duration);
    }
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export const toast = {
  success: (title, description) => useToastStore.getState().push({ title, description, variant: 'success' }),
  error: (title, description) => useToastStore.getState().push({ title, description, variant: 'error' }),
  warning: (title, description) => useToastStore.getState().push({ title, description, variant: 'warning' }),
  info: (title, description) => useToastStore.getState().push({ title, description, variant: 'info' }),
};

