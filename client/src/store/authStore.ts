import { create } from 'zustand';
import { api, User } from '../lib/api';

interface AuthState {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  loadUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: JSON.parse(localStorage.getItem('maven_user') || 'null'),
  isLoading: false,

  login: async (email, password) => {
    const { token, user } = await api.login(email, password);
    localStorage.setItem('maven_token', token);
    localStorage.setItem('maven_user', JSON.stringify(user));
    set({ user });
  },

  logout: () => {
    localStorage.removeItem('maven_token');
    localStorage.removeItem('maven_user');
    set({ user: null });
  },

  loadUser: async () => {
    const token = localStorage.getItem('maven_token');
    if (!token) return;
    set({ isLoading: true });
    try {
      const user = await api.getMe();
      localStorage.setItem('maven_user', JSON.stringify(user));
      set({ user });
    } catch {
      localStorage.removeItem('maven_token');
      localStorage.removeItem('maven_user');
      set({ user: null });
    } finally {
      set({ isLoading: false });
    }
  },
}));
