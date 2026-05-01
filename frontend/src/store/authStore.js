import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authAPI } from '../api';

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      isAuthenticated: false,

      setUser: (user) => set({ user, isAuthenticated: !!user }),

      setAccessToken: (token) => {
        if (token) localStorage.setItem('accessToken', token);
        else        localStorage.removeItem('accessToken');
        set({ accessToken: token });
      },

      login: async (credentials) => {
        const { data } = await authAPI.login(credentials);
        const { accessToken, user } = data.data;
        localStorage.setItem('accessToken', accessToken);
        set({ user, accessToken, isAuthenticated: true });
        return { success: true, user };
      },

      logout: async () => {
        try { await authAPI.logout(); } catch { /* ignore */ }
        localStorage.removeItem('accessToken');
        set({ user: null, accessToken: null, isAuthenticated: false });
      },

      // Called on app start — silently fails if session expired
      fetchMe: async () => {
        const token = localStorage.getItem('accessToken');
        if (!token) {
          set({ user: null, accessToken: null, isAuthenticated: false });
          return null;
        }
        try {
          const { data } = await authAPI.getMe();
          const user = data.data.user;
          set({ user, isAuthenticated: true });
          return user;
        } catch (err) {
          // Session expired or invalid — clear silently, no error shown
          localStorage.removeItem('accessToken');
          set({ user: null, accessToken: null, isAuthenticated: false });
          return null;
        }
      },

      updateUser: (updates) =>
        set((state) => ({ user: state.user ? { ...state.user, ...updates } : null })),
    }),
    {
      name: 'lf-auth',
      partialize: (state) => ({
        user:            state.user,
        accessToken:     state.accessToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

export default useAuthStore;