import { create } from 'zustand';
import { userAPI } from '../api';

const useNotificationStore = create((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,

  fetchNotifications: async () => {
    set({ isLoading: true });
    try {
      const { data } = await userAPI.getNotifications({ limit: 20 });
      set({ notifications: data.data.notifications, unreadCount: data.data.unreadCount, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  markAllRead: async () => {
    await userAPI.markAllRead();
    set({ unreadCount: 0, notifications: get().notifications.map((n) => ({ ...n, isRead: true })) });
  },

  addNotification: (notification) => {
    set((state) => ({
      notifications: [notification, ...state.notifications],
      unreadCount: state.unreadCount + 1,
    }));
  },
}));

export default useNotificationStore;
