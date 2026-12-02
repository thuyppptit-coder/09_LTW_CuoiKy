import { useState } from "react";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import { notifyOwnerCountsChanged } from "../../hooks/useOwnerNotifications";
import Badge from "../../components/Badge";
import Button from "../../components/Button";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import { ContactIcon } from "../../components/Icons";

const Contacts = () => {
    const { data, loading, error, refetch } = useFetch("/contacts");
    const [updatingId, setUpdatingId] = useState(null);
    const [actionError, setActionError] = useState("");
    const contacts = data?.data ?? [];

    const handleMarkContacted = async (id) => {
        setUpdatingId(id);
        setActionError("");
        try {
            await api(`/contacts/${id}/status`, {
                method: "PATCH",
                body: { status: "Đã liên hệ" },
            });
            refetch();
            notifyOwnerCountsChanged();
        } catch (err) {
            setActionError(err.message);
        } finally {
            setUpdatingId(null);
        }
    };

    if (loading) return <Spinner />;
    if (error) {
        return (
            <p className="rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                {error}
            </p>
        );
    }
    if (contacts.length === 0) {
        return (
            <EmptyState
                icon={<ContactIcon className="h-6 w-6" />}
                title="Chưa có liên hệ nào."
            />
        );
    }

    return (
        <div className="space-y-4">
            {actionError && (
                <p className="rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                    {actionError}
                </p>
            )}

            <ul className="space-y-3">
                {contacts.map((c) => (
                    <li key={c._id} className="rounded-3xl bg-cream-card p-5 dark:bg-slate-900">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-start gap-3.5">
                                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream text-ink dark:bg-slate-800 dark:text-slate-200">
                                    <ContactIcon className="h-5 w-5" />
                                </span>
                                <div>
                                    <p className="text-base font-bold tracking-tight tabular-nums">
                                        {c.fullName} · {c.phone}
                                    </p>
                                    {c.email && <p className="mt-0.5 text-sm opacity-70">{c.email}</p>}
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                {c.roomId && (
                                    <span className="rounded-full bg-pastel-yellow/75 px-3 py-1 text-xs font-medium text-amber-950 dark:bg-amber-300/25 dark:text-amber-200">
                                        Phòng {c.roomId.name}
                                    </span>
                                )}
                                <Badge color={c.status === "Mới" ? "blue" : "gray"}>{c.status}</Badge>
                            </div>
                        </div>

                        <p className="mt-3 rounded-2xl bg-cream/80 p-3.5 text-sm leading-relaxed dark:bg-slate-950/60">
                            {c.message}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs opacity-60 tabular-nums">
                                {new Date(c.createdAt).toLocaleString("vi-VN")}
                            </p>
                            {c.status === "Mới" && (
                                <Button
                                    onClick={() => handleMarkContacted(c._id)}
                                    disabled={updatingId === c._id}
                                >
                                    {updatingId === c._id ? "Đang cập nhật..." : "Đánh dấu đã liên hệ"}
                                </Button>
                            )}
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default Contacts;
