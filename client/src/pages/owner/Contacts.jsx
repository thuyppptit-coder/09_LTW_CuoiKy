import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import { notifyOwnerCountsChanged } from "../../hooks/useOwnerNotifications";
import Badge from "../../components/Badge";
import Button from "../../components/Button";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import { ArrowRightIcon, ContactIcon, PhoneIcon } from "../../components/Icons";
import useConfirm from "../../hooks/useConfirm";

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
    const [updatingId, setUpdatingId] = useState(null);
    const [actionError, setActionError] = useState("");
    const { confirm, confirmDialog } = useConfirm();
    const { data, loading, error, refetch } = useFetch("/contacts");

    const { contacts, counts } = useMemo(() => {
        const list = data?.data ?? [];
        const map = { "": list.length };
        for (const s of CONTACT_STATUSES) map[s] = 0;
        for (const item of list) {
            if (item.status in map) map[item.status] += 1;
        }
        return { contacts: list, counts: map };
    }, [data]);

    const visibleContacts = useMemo(
        () => (status ? contacts.filter((c) => c.status === status) : contacts),
        [contacts, status]
    );

    const handleStatusChange = async (id, nextStatus, currentStatus) => {
        if (!nextStatus || nextStatus === currentStatus) return;
        setUpdatingId(id);
        setActionError("");
        try {
            await api(`/contacts/${id}/status`, { method: "PATCH", body: { status: nextStatus } });
            refetch();
            notifyOwnerCountsChanged();
        } catch (err) {
            setActionError(err.message);
        } finally {
            setUpdatingId(null);
        }
    };

    const handleDelete = async (contact) => {
        if (!(await confirm({ title: "Xóa liên hệ", message: `Xóa liên hệ của ${contact.fullName}?` }))) return;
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

    return (
        <div className="space-y-5">
            {confirmDialog}
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-cream-card p-4 dark:bg-slate-900">
                {[["", "Tất cả"], ...CONTACT_STATUSES.map((item) => [item, item])].map(([value, label]) => (
                    <button
                        key={value || "all"}
                        type="button"
                        onClick={() => setStatus(value)}
                        className={`min-h-9 cursor-pointer rounded-lg px-3.5 py-1.5 text-sm font-medium tabular-nums transition-colors ${
                            status === value
                                ? "bg-ink text-white dark:bg-cream dark:text-ink"
                                : "bg-cream/80 text-ink/80 hover:bg-black/5 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        }`}
                    >
                        {label} ({counts[value] ?? 0})
                    </button>
                ))}
            </div>

            {(error || actionError) && (
                <p className="rounded-xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                    {error || actionError}
                </p>
            )}

            {loading ? (
                <Spinner />
            ) : visibleContacts.length === 0 ? (
                <EmptyState
                    icon={<ContactIcon className="h-6 w-6" />}
                    title="Không có liên hệ nào trong trạng thái này."
                />
            ) : (
                <ul className="space-y-3">
                    {visibleContacts.map((contact) => {
                        const phoneDigits = String(contact.phone || "").replace(/\D/g, "");
                        const busy = updatingId === contact._id;

                        return (
                            <li key={contact._id} className="rounded-xl bg-cream-card p-5 dark:bg-slate-900">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="flex items-start gap-3.5">
                                        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-cream text-ink dark:bg-slate-800 dark:text-slate-200">
                                            <ContactIcon className="h-5 w-5" />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="text-base font-bold tracking-tight tabular-nums">
                                                {contact.fullName} · {contact.phone}
                                            </p>
                                            <p className="mt-0.5 text-xs opacity-65 tabular-nums">
                                                {contact.email ? `${contact.email} · ` : ""}
                                                Gửi lúc {new Date(contact.createdAt).toLocaleString("vi-VN")}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {contact.roomId && (
                                            <span className="rounded-md bg-pastel-yellow/75 px-2.5 py-1 text-xs font-medium text-amber-950 dark:bg-amber-300/25 dark:text-amber-200">
                                                Phòng {contact.roomId.name}
                                            </span>
                                        )}
                                        <Badge color={STATUS_COLORS[contact.status] || "gray"}>{contact.status}</Badge>
                                    </div>
                                </div>

                                <p className="mt-3 whitespace-pre-line rounded-lg bg-cream/80 p-3.5 text-sm leading-relaxed dark:bg-slate-950/60">
                                    {contact.message}
                                </p>

                                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex flex-wrap items-center gap-2">
                                        {contact.phone && (
                                            <a
                                                href={`tel:${contact.phone}`}
                                                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-amber-200/80 px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-amber-300"
                                            >
                                                <PhoneIcon className="h-3.5 w-3.5" />
                                                <span>Gọi ngay</span>
                                            </a>
                                        )}
                                        {phoneDigits && (
                                            <a
                                                href={`https://zalo.me/${phoneDigits}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-brand px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink"
                                            >
                                                <span>Zalo</span>
                                                <ArrowRightIcon className="h-3.5 w-3.5" />
                                            </a>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <label htmlFor={`contact-status-${contact._id}`} className="text-xs font-medium opacity-70">
                                            Trạng thái:
                                        </label>
                                        <select
                                            id={`contact-status-${contact._id}`}
                                            aria-label={`Trạng thái liên hệ của ${contact.fullName}`}
                                            value={contact.status}
                                            disabled={busy}
                                            onChange={(event) => handleStatusChange(contact._id, event.target.value, contact.status)}
                                            className="min-h-10 rounded-lg border border-black/10 bg-white/80 px-3 py-2 text-sm text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-ink/20 disabled:opacity-60 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100"
                                        >
                                            {CONTACT_STATUSES.map((item) => (
                                                <option key={item} value={item}>{item}</option>
                                            ))}
                                        </select>
                                        <Button
                                            variant="secondary"
                                            onClick={() => navigate("/owner/contracts", { state: { contact } })}
                                            disabled={busy}
                                        >
                                            Tạo hợp đồng
                                        </Button>
                                        <Button
                                            variant="danger"
                                            onClick={() => handleDelete(contact)}
                                            disabled={busy}
                                        >
                                            Xóa
                                        </Button>
                                    </div>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
};

export default Contacts;