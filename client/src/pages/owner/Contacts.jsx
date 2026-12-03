import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import { notifyOwnerCountsChanged } from "../../hooks/useOwnerNotifications";
import Badge from "../../components/Badge";
import Button from "../../components/Button";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import { ContactIcon } from "../../components/Icons";

const CONTACT_STATUSES = ["Mới", "Đã liên hệ", "Đã hẹn xem", "Đã chốt", "Không thuê"];
const STATUS_COLORS = {
    "Mới": "blue",
    "Đã liên hệ": "yellow",
    "Đã hẹn xem": "pink",
    "Đã chốt": "green",
    "Không thuê": "gray",
};

const Contacts = () => {
    const navigate = useNavigate();
    const [status, setStatus] = useState("");
    const [statusDrafts, setStatusDrafts] = useState({});
    const [updatingId, setUpdatingId] = useState(null);
    const [actionError, setActionError] = useState("");
    const path = useMemo(() => status ? `/contacts?status=${encodeURIComponent(status)}` : "/contacts", [status]);
    const { data, loading, error, refetch } = useFetch(path);
    const contacts = data?.data ?? [];

    const handleUpdateStatus = async (id, nextStatus) => {
        setUpdatingId(id);
        setActionError("");
        try {
            await api(`/contacts/${id}/status`, { method: "PATCH", body: { status: nextStatus } });
            setStatusDrafts((previous) => {
                const next = { ...previous };
                delete next[id];
                return next;
            });
            refetch();
            notifyOwnerCountsChanged();
        } catch (err) {
            setActionError(err.message);
        } finally {
            setUpdatingId(null);
        }
    };

    const handleDelete = async (contact) => {
        if (!window.confirm(`Xóa liên hệ của ${contact.fullName}?`)) return;
        setUpdatingId(contact._id);
        setActionError("");
        try {
            await api(`/contacts/${contact._id}`, { method: "DELETE" });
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

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 rounded-3xl bg-cream-card px-5 py-4 dark:bg-slate-900">
                <label htmlFor="contactStatus" className="text-sm font-medium opacity-75">Lọc theo trạng thái:</label>
                <select
                    id="contactStatus"
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    className="min-h-10 rounded-xl border border-black/10 bg-white/70 px-4 py-2 text-sm text-ink dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100"
                >
                    <option value="">Tất cả</option>
                    {CONTACT_STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
            </div>

            {actionError && (
                <p className="rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">{actionError}</p>
            )}

            {contacts.length === 0 ? (
                <EmptyState icon={<ContactIcon className="h-6 w-6" />} title="Không có liên hệ nào trong trạng thái này." />
            ) : (
                <ul className="space-y-3">
                    {contacts.map((contact) => (
                        <li key={contact._id} className="rounded-3xl bg-cream-card p-5 dark:bg-slate-900">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="flex items-start gap-3.5">
                                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream text-ink dark:bg-slate-800 dark:text-slate-200">
                                        <ContactIcon className="h-5 w-5" />
                                    </span>
                                    <div className="min-w-0">
                                        <p className="text-base font-bold tracking-tight tabular-nums">{contact.fullName} · {contact.phone}</p>
                                        {contact.email && <p className="mt-0.5 text-sm opacity-70">{contact.email}</p>}
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    {contact.roomId && (
                                        <span className="rounded-full bg-pastel-yellow/75 px-3 py-1 text-xs font-medium text-amber-950 dark:bg-amber-300/25 dark:text-amber-200">
                                            Phòng {contact.roomId.name}
                                        </span>
                                    )}
                                    <Badge color={STATUS_COLORS[contact.status] || "gray"}>{contact.status}</Badge>
                                </div>
                            </div>

                            <p className="mt-3 rounded-2xl bg-cream/80 p-3.5 text-sm leading-relaxed dark:bg-slate-950/60">{contact.message}</p>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                <p className="text-xs opacity-60 tabular-nums">{new Date(contact.createdAt).toLocaleString("vi-VN")}</p>
                                <div className="flex flex-wrap items-center gap-2">
                                    <select
                                        aria-label={`Trạng thái liên hệ của ${contact.fullName}`}
                                        value={statusDrafts[contact._id] ?? contact.status}
                                        disabled={updatingId === contact._id}
                                        onChange={(event) => setStatusDrafts((previous) => ({ ...previous, [contact._id]: event.target.value }))}
                                        className="min-h-10 rounded-xl border border-black/10 bg-white/70 px-3 py-2 text-sm text-ink dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100"
                                    >
                                        {CONTACT_STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
                                    </select>
                                    <Button
                                        variant="secondary"
                                        onClick={() => handleUpdateStatus(contact._id, statusDrafts[contact._id] ?? contact.status)}
                                        disabled={updatingId === contact._id || !statusDrafts[contact._id] || statusDrafts[contact._id] === contact.status}
                                    >
                                        Cập nhật trạng thái
                                    </Button>
                                    <Button
                                        variant="secondary"
                                        onClick={() => navigate("/owner/contracts", { state: { contact } })}
                                    >
                                        Tạo hợp đồng
                                    </Button>
                                    <Button
                                        variant="danger"
                                        onClick={() => handleDelete(contact)}
                                        disabled={updatingId === contact._id}
                                    >
                                        Xóa liên hệ
                                    </Button>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default Contacts;
