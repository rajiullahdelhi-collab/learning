import { useEffect, useState, useCallback, useRef } from "react";
import { notificationsApi } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const POLL_MS = 30000; // 30s

export function useNotifications() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef(null);

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [list, count] = await Promise.all([
        notificationsApi.list(30),
        notificationsApi.unreadCount(),
      ]);
      setItems(list);
      setUnread(count);
    } catch {
      /* silent */
    } finally { setLoading(false); }
  }, [user]);

  useEffect(() => {
    if (!user) { setItems([]); setUnread(0); return; }
    refresh();
    timerRef.current = setInterval(refresh, POLL_MS);
    return () => clearInterval(timerRef.current);
  }, [user, refresh]);

  const markRead = useCallback(async (id) => {
    try { await notificationsApi.markRead(id); refresh(); } catch { /* */ }
  }, [refresh]);

  const markAllRead = useCallback(async () => {
    try { await notificationsApi.markAllRead(); refresh(); } catch { /* */ }
  }, [refresh]);

  return { items, unread, loading, refresh, markRead, markAllRead };
}
