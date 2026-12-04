import { useState, useMemo } from "react";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import { notifyOwnerCountsChanged } from "../../hooks/useOwnerNotifications";
import Button from "../../components/Button";
import Badge from "../../components/Badge";
import Modal from "../../components/Modal";
import Pagination from "../../components/Pagination";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import { RepairIcon } from "../../components/Icons";
import { STATUS_LABELS, NEXT_STATUS, NEXT_LABELS } from "../../utils/repairStatus";
import { imageUrl } from "../../utils/imageUrl";

const STATUS_COLORS = { new: "blue", in_progress: "yellow", done: "green" };

const RepairThumbnail = ({ src }) => {
    const [failed, setFailed] = useState(false);
    const resolvedSrc = imageUrl(src);

    if (failed || !resolvedSrc) {
        return (
            <div className="flex h-20 w-20 items-center justify-center rounded-xl border border-dashed border-black/15 bg-cream px-2 text-center text-[11px] opacity-65 dark:border-white/15 dark:bg-slate-800">
                Lỗi tải ảnh
            </div>
        );
    }

    return (
        <a
            href={resolvedSrc}
            target="_blank"
            rel="noreferrer"
            className="overflow-hidden rounded-xl border border-black/10 transition-opacity hover:opacity-85 dark:border-white/10"
        >
            <img
                src={resolvedSrc}
                alt="Ảnh sự cố"
                loading="lazy"
                onError={() => setFailed(true)}
                className="h-20 w-20 object-cover"
            />
        </a>
    );
};

const Repairs = () => {
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);
    const [confirming, setConfirming] = useState(null);
    const [actionError, setActionError] = useState("");

    const path = useMemo(() => {
        const query = new URLSearchParams({ page, limit: 10 });
        if (status) query.set("status", status);
        return `/repairs?${query}`;
    }, [status, page]);

    const { data, loading, error, refetch } = useFetch(path);
    const repairs = data?.repairs ?? [];

    const handleFilter = (e) => {
        setStatus(e.target.value);
        setPage(1);
    };

    const handleConfirm = async () => {
        try {
            await api(`/repairs/${confirming._id}/status`, {
                method: "PATCH",
                body: { status: NEXT_STATUS[confirming.status] },
            });
            setConfirming(null);
            refetch();
            notifyOwnerCountsChanged();
        } catch (err) {
            setActionError(err.message);
            setConfirming(null);
        }
    };

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3 rounded-3xl bg-cream-card px-5 py-4 dark:bg-slate-900">
                <label htmlFor="status" className="text-sm font-medium opacity-75">
                    Lọc theo trạng thái:
                </label>
                <select
                    id="status"
                    value={status}
                    onChange={handleFilter}
                    className="min-h-10 rounded-xl border border-black/10 bg-white/70 px-4 py-2 text-sm text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-ink/20 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:ring-white/20"
                >
                    <option value="">Tất cả</option>
                    {Object.entries(STATUS_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                    ))}
                </select>
            </div>

            {(error || actionError) && (
                <p className="rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                    {error || actionError}
                </p>
            )}

            {loading ? (
                <Spinner />
            ) : repairs.length === 0 ? (
                <EmptyState
                    icon={<RepairIcon className="h-6 w-6" />}
                    title="Không có yêu cầu nào."
                />
            ) : (
                <ul className="space-y-3">
                    {repairs.map((r) => (
                        <li key={r._id} className="rounded-3xl bg-cream-card p-5 dark:bg-slate-900">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="flex items-start gap-3.5">
                                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream text-ink dark:bg-slate-800 dark:text-slate-200">
                                        <RepairIcon className="h-5 w-5" />
                                    </span>
                                    <div>
                                        <h2 className="text-base font-bold tracking-tight">{r.title}</h2>
                                        <p className="mt-0.5 text-sm opacity-70 tabular-nums">
                                            {r.roomId?.name && `Phòng ${r.roomId.name} · `}
                                            {r.tenantId?.name} {r.tenantId?.phone && `· ${r.tenantId.phone}`}
                                        </p>
                                    </div>
                                </div>
                                <Badge color={STATUS_COLORS[r.status]}>{STATUS_LABELS[r.status]}</Badge>
                            </div>

                            {r.description && (
                                <p className="mt-3 rounded-2xl bg-cream/80 p-3.5 text-sm leading-relaxed dark:bg-slate-950/60">
                                    {r.description}
                                </p>
                            )}

                            {r.images.length > 0 && (
                                <div className="mt-3 flex flex-wrap gap-2.5">
                                    {r.images.map((src) => (
                                        <RepairThumbnail key={src} src={src} />
                                    ))}
                                </div>
                            )}

                            {NEXT_STATUS[r.status] && (
                                <div className="mt-4">
                                    <Button onClick={() => setConfirming(r)}>
                                        {NEXT_LABELS[r.status]}
                                    </Button>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            <Pagination page={page} totalPages={data?.totalPages ?? 1} onPageChange={setPage} />

            <Modal open={!!confirming} title="Xác nhận" onClose={() => setConfirming(null)}>
                <p className="mb-5 text-sm leading-relaxed">
                    Chuyển yêu cầu <strong>"{confirming?.title}"</strong> sang trạng thái{" "}
                    <strong>{confirming && STATUS_LABELS[NEXT_STATUS[confirming.status]]}</strong>?
                </p>
                <div className="flex justify-end gap-2">
                    <Button variant="secondary" onClick={() => setConfirming(null)}>Hủy</Button>
                    <Button onClick={handleConfirm}>Xác nhận</Button>
                </div>
            </Modal>
        </div>
    );
};

export default Repairs;
