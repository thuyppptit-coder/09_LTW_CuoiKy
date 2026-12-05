import { useCallback, useEffect, useState } from "react";
import api from "../services/api";

const POLL_MS = 30000;

export default function useTenantNotifications(enabled, pathname) {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);

    const fetchNotifications = useCallback(async () => {
        if (!enabled) return;
        try {
            const res = await api("/notifications?limit=8&page=1");
            setNotifications(res.data ?? []);
            setUnreadCount(Number(res.unreadCount || 0));
        } catch {
            // Giữ nguyên dữ liệu hiện có nếu lỗi mạng tạm thời
        }
    }, [enabled]);

    useEffect(() => {
        if (!enabled) return undefined;
        let cancelled = false;
        let timerId = null;

        const load = async () => {
            if (document.visibilityState === "hidden") return;
            try {
                const res = await api("/notifications?limit=8&page=1");
                if (cancelled) return;
                setNotifications(res.data ?? []);
                setUnreadCount(Number(res.unreadCount || 0));
            } catch {
                // Bỏ qua lỗi mạng tạm thời
            }
        };

        const startPolling = () => {
            if (timerId) clearInterval(timerId);
            if (document.visibilityState === "visible") {
                timerId = setInterval(load, POLL_MS);
            }
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                load();
                startPolling();
            } else if (timerId) {
                clearInterval(timerId);
                timerId = null;
            }
        };

        const handleRefresh = () => load();

        load();
        startPolling();
        document.addEventListener("visibilitychange", handleVisibilityChange);
        window.addEventListener("tenant-notifications-refresh", handleRefresh);

        return () => {
            cancelled = true;
            if (timerId) clearInterval(timerId);
            document.removeEventListener("visibilitychange", handleVisibilityChange);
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
            window.dispatchEvent(new Event("tenant-notifications-refresh"));
        } catch {
            // Bỏ qua nếu lỗi
        }
    }, []);

    const markAllRead = useCallback(async () => {
        try {
            await api("/notifications/read-all", { method: "PATCH" });
            setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
            setUnreadCount(0);
            window.dispatchEvent(new Event("tenant-notifications-refresh"));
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
