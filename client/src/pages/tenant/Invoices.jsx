import { useState, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Clock3, ReceiptText } from "lucide-react";
import useFetch from "../../hooks/useFetch";
import Badge from "../../components/Badge";
import Button from "../../components/Button";
import Pagination from "../../components/Pagination";
import Spinner from "../../components/Spinner";
import MonthPicker from "../../components/MonthPicker";
import { InvoiceIcon, ChevronRightIcon } from "../../components/Icons";
import { formatMoney, formatMonth, formatDate } from "../../utils/format";
import { INVOICE_LABELS, INVOICE_COLORS } from "../../utils/tenantInvoiceStatus";

const selectClass =
    "min-h-9 rounded-xl border border-black/10 bg-cream/60 px-3 py-1.5 text-sm text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-brand/25 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:ring-emerald-400/25";

const Invoices = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const initialStatusParam = searchParams.get("status") || "";
    const hasExplicitStatus = initialStatusParam === "issued" || initialStatusParam === "paid";

    const [monthOverride, setMonthOverride] = useState(() => (hasExplicitStatus ? "all" : null));
    const [statusOverride, setStatusOverride] = useState(() => (hasExplicitStatus ? initialStatusParam : null));
    const [scope, setScope] = useState("all");
    const [page, setPage] = useState(1);

    // Server tính sẵn số liệu tổng hợp ban đầu cho bộ lọc mặc định
    const { data: initialData, loading: initialLoading } = useFetch("/invoices/mine?month=all&limit=1");
    const initialUnpaidCount = initialData?.summary?.unpaidCount ?? 0;

    // Mặc định: nếu có hóa đơn chưa thanh toán -> hiển thị status=issued; ngược lại -> tất cả hóa đơn mới nhất
    const month = monthOverride ?? "all";
    const status = statusOverride ?? (!hasExplicitStatus && initialUnpaidCount > 0 ? "issued" : "");
    const isAllMonths = month === "all";

    const path = useMemo(() => {
        const query = new URLSearchParams({ page, limit: 6, month, scope });
        if (status) query.set("status", status);
        return `/invoices/mine?${query}`;
    }, [month, status, scope, page]);

    const { data, loading, error } = useFetch(path);
    const invoices = data?.invoices ?? [];
    const hasPastInvoices = Boolean(data?.hasPastInvoices || initialData?.hasPastInvoices);
    const summaryLoading = loading && !data?.summary && initialLoading;
    const summary = data?.summary ?? { unpaidCount: 0, unpaidTotal: 0, paidCount: 0, totalCount: 0 };

    const handleShowAll = () => {
        setMonthOverride("all");
        setStatusOverride("");
        setScope("all");
        setPage(1);
        setSearchParams({}, { replace: true });
    };

    const handleFilterStatus = (nextStatus) => {
        setStatusOverride(nextStatus);
        setMonthOverride("all");
        setPage(1);
        if (nextStatus) {
            setSearchParams({ status: nextStatus }, { replace: true });
        } else {
            setSearchParams({}, { replace: true });
        }
    };

    return (
        <div className="space-y-6">
            {/* Hàng 3 thẻ tóm tắt */}
            <div className="grid gap-4 sm:grid-cols-3">
                <button
                    type="button"
                    onClick={() => handleFilterStatus("issued")}
                    className="cursor-pointer rounded-3xl border border-black/10 bg-white p-5 text-left shadow-xs transition-all hover:border-amber-400/60 hover:shadow-md dark:border-white/10 dark:bg-slate-900"
                >
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-ink/60 dark:text-slate-400">
                            Cần thanh toán
                        </p>
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                            <Clock3 className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-2.5 text-2xl font-extrabold tracking-tight text-amber-700 tabular-nums dark:text-amber-300">
                        {summaryLoading ? "—" : `${summary.unpaidCount} hóa đơn`}
                    </p>
                    <p className="mt-1 text-xs font-medium text-ink/70 tabular-nums dark:text-slate-400">
                        {summaryLoading ? "Đang tính..." : `Tổng ${formatMoney(summary.unpaidTotal)}`}
                    </p>
                </button>

                <button
                    type="button"
                    onClick={() => handleFilterStatus("paid")}
                    className="cursor-pointer rounded-3xl border border-black/10 bg-white p-5 text-left shadow-xs transition-all hover:border-brand/40 hover:shadow-md dark:border-white/10 dark:bg-slate-900"
                >
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-ink/60 dark:text-slate-400">
                            Đã thanh toán
                        </p>
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-brand-soft text-brand dark:bg-emerald-500/20 dark:text-emerald-300">
                            <CheckCircle2 className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-2.5 text-2xl font-extrabold tracking-tight text-brand tabular-nums dark:text-emerald-400">
                        {summaryLoading ? "—" : `${summary.paidCount} hóa đơn`}
                    </p>
                    <p className="mt-1 text-xs text-ink/65 dark:text-slate-400">Hoàn tất thanh toán</p>
                </button>

                <button
                    type="button"
                    onClick={handleShowAll}
                    className="cursor-pointer rounded-3xl border border-black/10 bg-white p-5 text-left shadow-xs transition-all hover:border-brand/40 hover:shadow-md dark:border-white/10 dark:bg-slate-900"
                >
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-ink/60 dark:text-slate-400">
                            Tổng hóa đơn
                        </p>
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-cream-card text-ink dark:bg-slate-800 dark:text-slate-200">
                            <ReceiptText className="h-4 w-4" />
                        </span>
                    </div>
                    <p className="mt-2.5 text-2xl font-extrabold tracking-tight text-ink tabular-nums dark:text-white">
                        {summaryLoading ? "—" : `${summary.totalCount} hóa đơn`}
                    </p>
                    <p className="mt-1 text-xs text-ink/65 dark:text-slate-400">Tất cả các kỳ thuê</p>
                </button>
            </div>

            {/* Bộ lọc 1 hàng gọn */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white px-4 py-3 shadow-xs dark:border-white/10 dark:bg-slate-900">
                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                        <label htmlFor="invoice-month" className="text-xs font-semibold opacity-75">
                            Tháng:
                        </label>
                        <MonthPicker
                            id="invoice-month"
                            value={month}
                            onChange={(nextMonth) => {
                                setMonthOverride(nextMonth);
                                setPage(1);
                            }}
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        <label htmlFor="status" className="text-xs font-semibold opacity-75">
                            Trạng thái:
                        </label>
                        <select
                            id="status"
                            value={status}
                            onChange={(e) => {
                                const nextStatus = e.target.value;
                                setStatusOverride(nextStatus);
                                setPage(1);
                                if (nextStatus) {
                                    setSearchParams({ status: nextStatus }, { replace: true });
                                } else {
                                    setSearchParams({}, { replace: true });
                                }
                            }}
                            className={selectClass}
                        >
                            <option value="">Tất cả</option>
                            {Object.entries(INVOICE_LABELS).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                            ))}
                        </select>
                    </div>

                    {hasPastInvoices && (
                        <div className="flex items-center gap-2">
                            <label htmlFor="invoice-scope" className="text-xs font-semibold opacity-75">
                                Hợp đồng:
                            </label>
                            <select
                                id="invoice-scope"
                                value={scope}
                                onChange={(e) => {
                                    setScope(e.target.value);
                                    setPage(1);
                                }}
                                className={selectClass}
                            >
                                <option value="all">Tất cả</option>
                                <option value="active">Đang hiệu lực</option>
                                <option value="past">Hợp đồng cũ</option>
                            </select>
                        </div>
                    )}

                    <Button
                        variant={isAllMonths && !status && scope === "all" ? "primary" : "secondary"}
                        onClick={handleShowAll}
                        className={`min-h-9 px-3.5 py-1.5 text-xs ${
                            isAllMonths && !status && scope === "all"
                                ? "bg-brand text-white hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink"
                                : ""
                        }`}
                    >
                        Tất cả hóa đơn
                    </Button>
                </div>

                <p className="text-xs font-medium opacity-70">
                    Đang xem:{" "}
                    <span className="font-semibold">
                        {isAllMonths ? "Tất cả tháng" : formatMonth(month)}
                        {status ? ` · ${INVOICE_LABELS[status]}` : ""}
                        {scope === "active" ? " · Hợp đồng đang hiệu lực" : scope === "past" ? " · Hợp đồng cũ" : ""}
                    </span>
                </p>
            </div>

            {error && (
                <p className="rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                    {error}
                </p>
            )}

            {loading ? (
                <Spinner />
            ) : invoices.length === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/10 bg-white px-5 py-4 shadow-xs dark:border-white/10 dark:bg-slate-900">
                    <p className="text-sm text-ink/75 dark:text-slate-300">
                        {scope === "active"
                            ? "Không có hóa đơn thuộc hợp đồng đang hiệu lực."
                            : status || !isAllMonths || scope !== "all"
                              ? "Không có hóa đơn phù hợp với bộ lọc hiện tại."
                              : "Bạn chưa có hóa đơn nào."}
                    </p>
                    {(status || !isAllMonths || scope !== "all") && (
                        <Button
                            onClick={handleShowAll}
                            className="min-h-9 bg-brand px-4 py-1.5 text-xs text-white hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink"
                        >
                            Xem tất cả hóa đơn
                        </Button>
                    )}
                </div>
            ) : (
                <ul className="space-y-4">
                    {invoices.map((inv) => (
                        <li key={inv._id}>
                            <Link
                                to={`/tenant/invoices/${inv._id}`}
                                className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-black/10 bg-white p-5 shadow-xs transition-all hover:border-brand/35 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 dark:border-white/10 dark:bg-slate-900 dark:hover:border-emerald-400/35"
                            >
                                <div className="flex items-center gap-3.5">
                                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand dark:bg-emerald-500/20 dark:text-emerald-300">
                                        <InvoiceIcon className="h-5 w-5" />
                                    </span>
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p className="text-base font-bold tracking-tight">{formatMonth(inv.month)}</p>
                                            {inv.contractId?.status && inv.contractId.status !== "active" && (
                                                <Badge color="gray">Hợp đồng cũ</Badge>
                                            )}
                                        </div>
                                        <p className="text-sm text-ink/65 dark:text-slate-400">
                                            Phòng {inv.roomId?.name || "—"}
                                            {inv.dueDate ? ` · Hạn trả: ${formatDate(inv.dueDate)}` : ""}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="text-right">
                                        <p className="text-lg font-extrabold text-brand tabular-nums dark:text-emerald-400">
                                            {formatMoney(inv.total)}
                                        </p>
                                        <div className="mt-1">
                                            <Badge color={INVOICE_COLORS[inv.status]}>
                                                {INVOICE_LABELS[inv.status]}
                                            </Badge>
                                        </div>
                                    </div>
                                    <ChevronRightIcon className="h-5 w-5 shrink-0 opacity-45" />
                                </div>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}

            <Pagination page={page} totalPages={data?.totalPages ?? 1} onPageChange={setPage} />
        </div>
    );
};

export default Invoices;
