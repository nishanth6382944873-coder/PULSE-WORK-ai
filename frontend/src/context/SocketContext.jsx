import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import { API_BASE_URL, activitiesApi } from "../services/api";
import { useAuth } from "./authState";
import { SocketContext } from "./socketState";

export function SocketProvider({ children }) {
  const { isAuthenticated, token } = useAuth();
  const [status, setStatus] = useState("disconnected");
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [activities, setActivities] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setStatus("disconnected");
      setOnlineUsers([]);
      setActivities([]);
      setNotifications([]);
      setChatMessages([]);
      return;
    }

    let active = true;

    Promise.allSettled([
      activitiesApi.list({ limit: 30 }),
      activitiesApi.notifications()
    ]).then(([actRes, notifRes]) => {
      if (!active) return;
      if (actRes.status === "fulfilled" && Array.isArray(actRes.value.data?.data)) {
        setActivities(actRes.value.data.data);
      }
      if (notifRes.status === "fulfilled" && Array.isArray(notifRes.value.data?.data)) {
        setNotifications(notifRes.value.data.data);
      }
    });

    setStatus("connecting");
    const socket = io(API_BASE_URL, {
      withCredentials: true,
      auth: { token }
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      if (active) setStatus("connected");
    });

    socket.on("disconnect", () => {
      if (active) setStatus("disconnected");
    });

    socket.on("connect_error", () => {
      if (active) setStatus("disconnected");
    });

    socket.on("presence:update", (data) => {
      if (!active) return;
      setOnlineUsers(Array.isArray(data?.users) ? data.users : []);
    });

    socket.on("activity:new", (activity) => {
      if (!active || !activity?._id) return;
      setActivities((prev) => {
        if (prev.some((item) => item._id === activity._id)) return prev;
        return [activity, ...prev.slice(0, 49)];
      });
    });

    socket.on("notification:new", (notification) => {
      if (!active || !notification?._id) return;
      setNotifications((prev) => {
        if (prev.some((item) => item._id === notification._id)) return prev;
        return [{ ...notification, read: false }, ...prev.slice(0, 39)];
      });
    });

    socket.on("chat:message", (msg) => {
      if (!active || !msg?.id) return;
      setChatMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev.slice(-49), msg];
      });
    });

    return () => {
      active = false;
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated, token]);

  const sendChatMessage = useCallback((text) => {
    const trimmed = String(text || "").trim();
    if (!trimmed || !socketRef.current?.connected) return false;
    socketRef.current.emit("chat:send", { text: trimmed });
    return true;
  }, []);

  const markNotificationsRead = useCallback(async (id) => {
    setNotifications((prev) =>
      prev.map((n) => (!id || n._id === id ? { ...n, read: true } : n))
    );
    try {
      await activitiesApi.markRead(id);
    } catch {
      // Ignore network errors on read sync
    }
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const value = useMemo(
    () => ({
      status,
      onlineUsers,
      activities,
      notifications,
      unreadCount,
      chatMessages,
      sendChatMessage,
      markNotificationsRead
    }),
    [
      status,
      onlineUsers,
      activities,
      notifications,
      unreadCount,
      chatMessages,
      sendChatMessage,
      markNotificationsRead
    ]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}
