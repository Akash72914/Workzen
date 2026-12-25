import api from "./api";

export const getNotifications = (params) => api.get("/notifications", { params });

export const getUnreadCount = async () =>
  (await api.get("/notifications/unread-count")).unreadCount;

export const markAsRead = (notificationId) =>
  api.patch(`/notifications/${notificationId}/read`);

export const markAllAsRead = () => api.patch("/notifications/read-all");
