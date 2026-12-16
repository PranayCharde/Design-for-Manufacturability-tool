import { create } from 'zustand';
import { api } from '../services/api';

export const useAuthStore = create((set) => ({
  user: null,
  loading: true,
  initialized: false,

  fetchMe: async () => {
    set({ loading: true });
    try {
      const { user } = await api.get('/auth/me');
      set({ user, loading: false, initialized: true });
      return user;
    } catch {
      set({ user: null, loading: false, initialized: true });
      return null;
    }
  },

  login: async (credentials) => {
    const { user } = await api.post('/auth/login', credentials);
    set({ user, loading: false, initialized: true });
    return user;
  },

  register: async (payload) => {
    const { user } = await api.post('/auth/register', payload);
    set({ user, loading: false, initialized: true });
    return user;
  },

  logout: async () => {
    await api.post('/auth/logout');
    set({ user: null });
  },

  updateProfile: async (payload) => {
    const { user } = await api.patch('/auth/profile', payload);
    set({ user });
    return user;
  },
}));

