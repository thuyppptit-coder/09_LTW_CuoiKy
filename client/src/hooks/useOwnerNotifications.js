import { useState, useEffect } from "react";
import api from "../services/api";

const REFRESH_EVENT = "owner-notifications-refresh";
const POLL_INTERVAL_MS = 30000;

export const notifyOwnerCountsChanged = () => {
    window.dispatchEvent(new Event(REFRESH_EVENT));
};

const useOwnerNotifications = (enabled, pathname) => {
    const [counts, setCounts] = useState({ repairs: 0, contacts: 0 });

    useEffect(() => {
        if (!enabled) return undefined;

        let activeController = null;

        const fetchCounts = async () => {
            if (activeController) activeController.abort();
            const controller = new AbortController();
            activeController = controller;

            const [repairRes, contactRes] = await Promise.allSettled([
                api("/repairs?status=new&page=1&limit=1", { signal: controller.signal }),
                api(`/contacts?status=${encodeURIComponent("Mới")}`, { signal: controller.signal }),
            ]);

            if (controller.signal.aborted) return;

            setCounts((prev) => ({
                repairs:
                    repairRes.status === "fulfilled"
                        ? Number(repairRes.value?.total ?? 0)
                        : prev.repairs,
                contacts:
                    contactRes.status === "fulfilled"
                        ? (contactRes.value?.data ?? []).length
                        : prev.contacts,
            }));
        };

        fetchCounts();

        const handleRefresh = () => {
            fetchCounts();
        };

        const handleVisibility = () => {
            if (document.visibilityState === "visible") fetchCounts();
        };

        const timer = window.setInterval(() => {
            if (document.visibilityState === "visible") fetchCounts();
        }, POLL_INTERVAL_MS);

        window.addEventListener(REFRESH_EVENT, handleRefresh);
        window.addEventListener("focus", handleRefresh);
        document.addEventListener("visibilitychange", handleVisibility);

        return () => {
            if (activeController) activeController.abort();
            window.clearInterval(timer);
            window.removeEventListener(REFRESH_EVENT, handleRefresh);
            window.removeEventListener("focus", handleRefresh);
            document.removeEventListener("visibilitychange", handleVisibility);
        };
    }, [enabled, pathname]);

    return enabled ? counts : { repairs: 0, contacts: 0 };
};

export default useOwnerNotifications;
