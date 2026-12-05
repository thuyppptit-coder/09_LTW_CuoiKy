import { useCallback, useEffect, useState } from "react";
import api from "../services/api";

const POLL_MS = 30000;

export default function useTenantNotifications(enabled, pathname) {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);

    const fetchNotifications = useCallback(async () => {
        if (!enabled) return;
        try {
            const res = await api("/notifications?limit=20");
            setNotifications(res.data ?? []);
            setUnreadCount(Number(res.unreadCount || 0));
        } catch {
            // Giữ nguyên dữ liệu hiện có nếu lỗi mạng tạm thời
        }
    }, [enabled]);

    useEffect(() => {
        if (!enabled) return undefined;
        let cancelled = false;
        const load = async () => {
            try {
                const res = await api("/notifications?limit=20");
                if (cancelled) return;
                setNotifications(res.data ?? []);
                setUnreadCount(Number(res.unreadCount || 0));
            } catch {
                // Bỏ qua lỗi mạng tạm thời
            }
        };
        load();
        const timer = setInterval(load, POLL_MS);
        const handleRefresh = () => load();
        window.addEventListener("focus", handleRefresh);
        window.addEventListener("tenant-notifications-refresh", handleRefresh);
        return () => {
            cancelled = true;
            clearInterval(timer);
            window.removeEventListener("focus", handleRefresh);
            window.removeEventListener("tenant-notifications-refresh", handleRefresh);
        };
    }, [enabled, pathname]);

    const markRead = useCallback(async (id) => {
        try {
            await api(`/notifications/${id}/read`, { method: "PATCH" });
            setNotifications((prev) =>
                prev.map((item) => (item._id === id ? { ...item, isRead: true } : item))
            );
            setUnreadCount((prev) => Math.max(prev - 1, 0));
        } catch {
            // Bỏ qua nếu lỗi
        }
    }, []);

    const markAllRead = useCallback(async () => {
        try {
            await api("/notifications/read-all", { method: "PATCH" });
            setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
            setUnreadCount(0);
        } catch {
            // Bỏ qua nếu lỗi
        }
    }, []);

    return {
        notifications: enabled ? notifications : [],
        unreadCount: enabled ? unreadCount : 0,
        markRead,
        markAllRead,
        refetch: fetchNotifications,
    };
}
