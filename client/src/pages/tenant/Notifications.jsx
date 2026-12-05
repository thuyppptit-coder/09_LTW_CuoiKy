import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import api from "../../services/api";
import Spinner from "../../components/Spinner";
import Button from "../../components/Button";
import {
    CATEGORY_META,
    CATEGORY_OPTIONS,
    SEVERITY_STYLES,
    formatRelativeTime,
} from "../../utils/notificationMeta";

const PAGE_LIMIT = 15;

const Notifications = () => {
    const navigate = useNavigate();
    const [tab, setTab] = useState("all"); // all | unread
    const [category, setCategory] = useState("");
    const [items, setItems] = useState([]);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState("");

    const fetchPage = useCallback(
        async (targetPage, append = false) => {
            if (append) setLoadingMore(true);
            else setLoading(true);
            setError("");

            try {
                const params = new URLSearchParams({
                    page: String(targetPage),
                    limit: String(PAGE_LIMIT),
                });
                if (tab === "unread") params.set("unread", "true");
                if (category) params.set("category", category);

                const res = await api(`/notifications?${params}`);
                const nextList = res.data ?? [];
                setItems((prev) => (append ? [...prev, ...nextList] : nextList));
                setPage(res.page ?? targetPage);
                setHasMore(Boolean(res.hasMore));
                setUnreadCount(Number(res.unreadCount || 0));
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
                setLoadingMore(false);
            }
        },
        [tab, category]
    );

    useEffect(() => {
        let cancelled = false;
        const loadFirstPage = async () => {
            setLoading(true);
            setError("");
            try {
                const params = new URLSearchParams({
                    page: "1",
                    limit: String(PAGE_LIMIT),
                });
                if (tab === "unread") params.set("unread", "true");
                if (category) params.set("category", category);

                const res = await api(`/notifications?${params}`);
                if (cancelled) return;
                setItems(res.data ?? []);
                setPage(1);
                setHasMore(Boolean(res.hasMore));
                setUnreadCount(Number(res.unreadCount || 0));
            } catch (err) {
                if (!cancelled) setError(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        loadFirstPage();
        return () => {
            cancelled = true;
        };
    }, [tab, category]);

    const handleOpenItem = async (item) => {
        if (!item.isRead) {
            try {
                await api(`/notifications/${item._id}/read`, { method: "PATCH" });
                setItems((prev) =>
                    tab === "unread"
                        ? prev.filter((x) => x._id !== item._id)
                        : prev.map((x) => (x._id === item._id ? { ...x, isRead: true } : x))
                );
                setUnreadCount((prev) => Math.max(prev - 1, 0));
                window.dispatchEvent(new Event("tenant-notifications-refresh"));
            } catch {
                // Vẫn điều hướng dù đánh dấu lỗi
            }
        }
        if (item.link) {
            navigate(item.link);
        }
    };

    const handleMarkAllRead = async () => {
        try {
            await api("/notifications/read-all", { method: "PATCH" });
            setItems((prev) =>
                tab === "unread" ? [] : prev.map((x) => ({ ...x, isRead: true }))
            );
            setUnreadCount(0);
            window.dispatchEvent(new Event("tenant-notifications-refresh"));
        } catch (err) {
            setError(err.message);
        }
    };

    const handleDelete = async (e, id, wasUnread) => {
        e.stopPropagation();
        try {
            await api(`/notifications/${id}`, { method: "DELETE" });
            setItems((prev) => prev.filter((x) => x._id !== id));
            if (wasUnread) {
                setUnreadCount((prev) => Math.max(prev - 1, 0));
            }
            window.dispatchEvent(new Event("tenant-notifications-refresh"));
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="space-y-6">
            <section className="rounded-3xl border border-black/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-soft text-brand dark:bg-emerald-500/20 dark:text-emerald-300">
                            <Bell className="h-5 w-5" />
                        </span>
                        <div>
                            <h2 className="text-lg font-bold tracking-tight">Thông báo của bạn</h2>
                            <p className="text-xs text-ink/60 dark:text-slate-400">
                                Cập nhật từ chủ trọ về hóa đơn, sửa chữa, hợp đồng và thông báo chung
                            </p>
                        </div>
                    </div>

                    {unreadCount > 0 && (
                        <Button
                            variant="secondary"
                            onClick={handleMarkAllRead}
                            className="inline-flex min-h-9 items-center gap-1.5 px-3.5 py-1.5 text-xs"
                        >
                            <CheckCheck className="h-4 w-4" />
                            <span>Đánh dấu tất cả đã đọc ({unreadCount})</span>
                        </Button>
                    )}
                </div>

                {/* Tab Tất cả / Chưa đọc + Lọc theo nhóm */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-black/10 pt-4 dark:border-white/10">
                    <div className="inline-flex rounded-full border border-black/10 bg-cream/70 p-1 dark:border-white/10 dark:bg-slate-800/70">
                        {[
                            { key: "all", label: "Tất cả" },
                            { key: "unread", label: `Chưa đọc${unreadCount > 0 ? ` (${unreadCount})` : ""}` },
                        ].map((t) => (
                            <button
                                key={t.key}
                                type="button"
                                onClick={() => setTab(t.key)}
                                className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                                    tab === t.key
                                        ? "bg-brand text-white shadow-xs dark:bg-emerald-500 dark:text-ink"
                                        : "text-ink/75 hover:text-ink dark:text-slate-300"
                                }`}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                        {CATEGORY_OPTIONS.map((opt) => {
                            const active = category === opt.key;
                            return (
                                <button
                                    key={opt.key || "all"}
                                    type="button"
                                    onClick={() => setCategory(opt.key)}
                                    className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                                        active
                                            ? "border-brand bg-brand-soft font-semibold text-brand dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-300"
                                            : "border-black/10 bg-white text-ink/75 hover:border-brand/40 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300"
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {error && (
                    <p className="mt-4 rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                        {error}
                    </p>
                )}

                <div className="mt-5">
                    {loading ? (
                        <Spinner />
                    ) : items.length === 0 ? (
                        <div className="rounded-2xl border border-black/10 bg-cream/50 px-5 py-8 text-center dark:border-white/10 dark:bg-slate-800/40">
                            <p className="text-sm font-semibold text-ink dark:text-slate-200">
                                {tab === "unread"
                                    ? "Bạn đã đọc hết tất cả thông báo."
                                    : "Chưa có thông báo nào."}
                            </p>
                            <p className="mt-1 text-xs text-ink/60 dark:text-slate-400">
                                Khi chủ trọ phát hành hóa đơn, cập nhật sửa chữa hoặc xác nhận hợp đồng, thông báo sẽ
                                xuất hiện ngay tại đây.
                            </p>
                        </div>
                    ) : (
                        <ul className="divide-y divide-black/5 overflow-hidden rounded-2xl border border-black/10 dark:divide-white/10 dark:border-white/10">
                            {items.map((item) => {
                                const catMeta = CATEGORY_META[item.category] || CATEGORY_META.system;
                                const sevStyle = SEVERITY_STYLES[item.severity] || SEVERITY_STYLES.normal;
                                const CatIcon = catMeta.Icon;

                                return (
                                    <li key={item._id}>
                                        <div
                                            role="button"
                                            tabIndex={0}
                                            onClick={() => handleOpenItem(item)}
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter" || e.key === " ") {
                                                    e.preventDefault();
                                                    handleOpenItem(item);
                                                }
                                            }}
                                            className={`flex cursor-pointer items-start gap-3.5 px-4 py-3.5 transition-colors hover:bg-cream/80 dark:hover:bg-slate-800/70 ${sevStyle.row} ${
                                                item.isRead ? "opacity-75" : ""
                                            }`}
                                        >
                                            <span
                                                className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${catMeta.iconBox}`}
                                            >
                                                <CatIcon className="h-4 w-4" />
                                            </span>

                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    {!item.isRead && (
                                                        <span className="h-2 w-2 shrink-0 rounded-full bg-brand dark:bg-emerald-400" />
                                                    )}
                                                    <p
                                                        className={`text-sm leading-snug text-ink dark:text-slate-100 ${
                                                            item.isRead ? "font-medium" : "font-bold"
                                                        }`}
                                                    >
                                                        {item.title}
                                                    </p>
                                                    {sevStyle.label && (
                                                        <span
                                                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${sevStyle.badge}`}
                                                        >
                                                            {sevStyle.label}
                                                        </span>
                                                    )}
                                                </div>
                                                {item.body && (
                                                    <p className="mt-1 text-xs leading-relaxed text-ink/75 dark:text-slate-300">
                                                        {item.body}
                                                    </p>
                                                )}
                                                <p className="mt-1.5 text-[11px] text-ink/55 dark:text-slate-400">
                                                    {catMeta.label} · {formatRelativeTime(item.createdAt)}
                                                </p>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={(e) => handleDelete(e, item._id, !item.isRead)}
                                                aria-label="Xóa thông báo"
                                                title="Xóa thông báo"
                                                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink/45 transition-colors hover:bg-rose-100 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-rose-500/20 dark:hover:text-rose-300"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}

                    {hasMore && (
                        <div className="mt-4 flex justify-center">
                            <Button
                                variant="secondary"
                                disabled={loadingMore}
                                onClick={() => fetchPage(page + 1, true)}
                                className="min-h-9 px-5 text-xs"
                            >
                                {loadingMore ? "Đang tải thêm..." : "Tải thêm thông báo"}
                            </Button>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
};

export default Notifications;
