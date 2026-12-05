import { useState, useMemo } from "react";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import Button from "../../components/Button";
import Modal from "../../components/Modal";
import Pagination from "../../components/Pagination";
import InvoiceCard from "../../components/InvoiceCard";
import InvoiceDetailModal from "../../components/InvoiceDetailModal";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import { InvoiceIcon } from "../../components/Icons";
import useConfirm from "../../hooks/useConfirm";
import { STATUS_LABELS, NEXT_STATUS, ACTION_PATH, getTodayIso } from "../../utils/invoiceStatus";

const DEFAULT_DUE_DAYS = 7;

const getDefaultDueDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + DEFAULT_DUE_DAYS);
    return d.toLocaleDateString("en-CA");
};

const VIEW_TABS = [
    { value: "todo", label: "Cần xử lý" },
    { value: "month", label: "Tháng này" },
    { value: "all", label: "Tất cả" },
];

const VIEW_HINTS = {
    todo: "Hóa đơn đang chờ phát hành hoặc chờ thu, tháng cũ nhất ở trên cùng.",
    month: "Mọi hóa đơn của tháng hiện tại.",
    all: "Toàn bộ hóa đơn. Dùng ô tháng và trạng thái để tìm.",
};

const filterInputClass =
    "min-h-10 rounded-xl border border-black/10 bg-white/70 px-4 py-2 text-sm text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-ink/20 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:ring-white/20";

const Invoices = () => {
    const { confirm, confirmDialog } = useConfirm();
    const [view, setView] = useState("todo");
    const [month, setMonth] = useState("");
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);
    const [confirming, setConfirming] = useState(null);
    const [dueDate, setDueDate] = useState("");
    const [modalError, setModalError] = useState("");
    const [detail, setDetail] = useState(null);
    const [actionError, setActionError] = useState("");

    const path = useMemo(() => {
        const query = new URLSearchParams({ page, limit: 10 });
        query.set("view", view);
        if (view === "all") {
            if (month) query.set("month", month);
            if (status) query.set("status", status);
        }
        return `/invoices?${query}`;
    }, [month, status, view, page]);

    const { data, loading, error, refetch } = useFetch(path);
    const invoices = data?.invoices ?? [];

    const handleView = (value) => {
        setView(value);
        setMonth("");
        setStatus("");
        setPage(1);
    };

    const handleMonth = (e) => {
        setMonth(e.target.value);
        setPage(1);
    };

    const handleStatus = (e) => {
        setStatus(e.target.value);
        setPage(1);
    };

    const handleDelete = async (invoice) => {
        const room = invoice.roomId?.name ?? "—";
        const ok = await confirm({
            title: "Xóa hóa đơn nháp",
            message: `Xóa hóa đơn nháp phòng ${room} tháng ${invoice.month}? Sau khi xóa có thể lập lại hóa đơn tháng này.`,
        });
        if (!ok) return;
        setActionError("");
        try {
            await api(`/invoices/${invoice._id}`, { method: "DELETE" });
            if (invoices.length === 1 && page > 1) setPage(page - 1);
            else refetch();
        } catch (err) {
            setActionError(err.message);
        }
    };

    const openConfirmModal = (invoice) => {
        setActionError("");
        setModalError("");
        const todayIso = getTodayIso();
        const savedIso = invoice.dueDate ? new Date(invoice.dueDate).toISOString().slice(0, 10) : "";
        setDueDate(savedIso && savedIso >= todayIso ? savedIso : getDefaultDueDate());
        setConfirming(invoice);
    };

    const handleConfirm = async () => {
        setActionError("");
        setModalError("");
        if (confirming?.status === "draft" && dueDate && dueDate < getTodayIso()) {
            setModalError("Hạn thanh toán không được trước ngày phát hành.");
            return;
        }
        try {
            const options = { method: "PATCH" };
            if (confirming.status === "draft" && dueDate) {
                options.body = { dueDate };
            }
            await api(`/invoices/${confirming._id}/${ACTION_PATH[confirming.status]}`, options);
            setConfirming(null);
            refetch();
        } catch (err) {
            setActionError(err.message);
            setConfirming(null);
        }
    };

    return (
        <div className="space-y-5">
            <div className="space-y-3 rounded-3xl bg-cream-card px-5 py-4 dark:bg-slate-900">
                <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Phạm vi hóa đơn">
                    {VIEW_TABS.map(({ value, label }) => (
                        <button
                            key={value}
                            type="button"
                            role="tab"
                            aria-selected={view === value}
                            onClick={() => handleView(value)}
                            className={`min-h-10 cursor-pointer rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                                view === value
                                    ? "bg-ink text-white dark:bg-cream dark:text-ink"
                                    : "text-ink/75 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10"
                            }`}
                        >
                            {label}
                        </button>
                    ))}
                </div>
                <p className="text-xs opacity-70">{VIEW_HINTS[view]}</p>

                {view === "all" && (
                    <div className="flex flex-wrap items-center gap-4 border-t border-black/10 pt-3 dark:border-white/10">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <label htmlFor="month" className="text-sm font-medium opacity-75">
                                Tháng:
                            </label>
                            <input
                                id="month"
                                type="month"
                                value={month}
                                onChange={handleMonth}
                                className={`${filterInputClass} tabular-nums`}
                            />
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <label htmlFor="status" className="text-sm font-medium opacity-75">
                                Trạng thái:
                            </label>
                            <select
                                id="status"
                                value={status}
                                onChange={handleStatus}
                                className={filterInputClass}
                            >
                                <option value="">Tất cả</option>
                                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                                    <option key={value} value={value}>{label}</option>
                                ))}
                                <option value="overdue">Quá hạn</option>
                            </select>
                        </div>
                    </div>
                )}
            </div>

            {(error || actionError) && (
                <p className="rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                    {error || actionError}
                </p>
            )}

            {loading ? (
                <Spinner />
            ) : invoices.length === 0 ? (
                <EmptyState
                    icon={<InvoiceIcon className="h-6 w-6" />}
                    title="Không có hóa đơn nào."
                />
            ) : (
                <ul className="space-y-3">
                    {invoices.map((inv) => (
                        <InvoiceCard
                            key={inv._id}
                            invoice={inv}
                            onDetail={setDetail}
                            onAction={openConfirmModal}
                            onDelete={handleDelete}
                        />
                    ))}
                </ul>
            )}

            <Pagination page={page} totalPages={data?.totalPages ?? 1} onPageChange={setPage} />

            <Modal open={!!confirming} title="Xác nhận" onClose={() => setConfirming(null)}>
                <p className="mb-4 text-sm leading-relaxed">
                    Chuyển hóa đơn phòng <strong>{confirming?.roomId?.name ?? "—"}</strong> tháng{" "}
                    <strong className="tabular-nums">{confirming?.month}</strong> sang trạng thái{" "}
                    <strong>{confirming && STATUS_LABELS[NEXT_STATUS[confirming.status]]}</strong>?
                </p>
                {confirming?.status === "draft" && (
                    <div className="mb-5 space-y-1.5">
                        <label htmlFor="issue-due-date" className="block text-sm font-medium">
                            Hạn thanh toán
                        </label>
                        <input
                            id="issue-due-date"
                            type="date"
                            min={getTodayIso()}
                            value={dueDate}
                            onChange={(e) => {
                                setDueDate(e.target.value);
                                setModalError("");
                            }}
                            className={`${filterInputClass} w-full tabular-nums`}
                        />
                        <p className="text-xs opacity-70">Mặc định 7 ngày kể từ ngày phát hành.</p>
                        {modalError && (
                            <p className="text-xs font-medium text-rose-700 dark:text-rose-300">{modalError}</p>
                        )}
                    </div>
                )}
                <div className="flex justify-end gap-2">
                    <Button variant="secondary" onClick={() => setConfirming(null)}>Hủy</Button>
                    <Button onClick={handleConfirm}>Xác nhận</Button>
                </div>
            </Modal>

            <InvoiceDetailModal invoice={detail} onClose={() => setDetail(null)} />
            {confirmDialog}
        </div>
    );
};

export default Invoices;