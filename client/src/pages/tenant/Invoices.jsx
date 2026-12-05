import { useState, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import useFetch from "../../hooks/useFetch";
import Badge from "../../components/Badge";
import Button from "../../components/Button";
import Pagination from "../../components/Pagination";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import MonthPicker from "../../components/MonthPicker";
import { InvoiceIcon, ChevronRightIcon } from "../../components/Icons";
import { formatMoney, formatMonth, formatDate } from "../../utils/format";
import { INVOICE_LABELS, INVOICE_COLORS } from "../../utils/tenantInvoiceStatus";

const getCurrentMonth = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
};

const selectClass =
    "min-h-10 rounded-xl border border-black/10 bg-cream/60 px-4 py-2 text-sm text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-brand/25 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:ring-emerald-400/25";

const Invoices = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const initialStatusParam = searchParams.get("status") || "";
    const hasExplicitStatus = initialStatusParam === "issued" || initialStatusParam === "paid";

    const [monthOverride, setMonthOverride] = useState(() => (hasExplicitStatus ? "all" : null));
    const [statusOverride, setStatusOverride] = useState(() => (hasExplicitStatus ? initialStatusParam : null));
    const [page, setPage] = useState(1);

    // Nếu vào trang không có query filter và đang có hóa đơn chưa thanh toán → mặc định lọc "Chưa thanh toán"
    const { data: unpaidCheck } = useFetch(
        hasExplicitStatus ? null : "/invoices/mine?month=all&status=issued&limit=1"
    );

    const hasUnpaidDefault = !hasExplicitStatus && (unpaidCheck?.invoices ?? []).length > 0;
    const month = monthOverride ?? (hasUnpaidDefault ? "all" : getCurrentMonth());
    const status = statusOverride ?? (hasUnpaidDefault ? "issued" : "");

    const isAllMonths = month === "all";

    const path = useMemo(() => {
        const query = new URLSearchParams({ page, limit: 6, month });
        if (status) query.set("status", status);
        return `/invoices/mine?${query}`;
    }, [month, status, page]);

    const { data, loading, error } = useFetch(path);
    const invoices = data?.invoices ?? [];
    const availableMonths = data?.months ?? [];

    const handleShowAll = () => {
        setMonthOverride("all");
        setPage(1);
    };

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-black/10 bg-white px-5 py-4 shadow-xs dark:border-white/10 dark:bg-slate-900">
                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                        <label htmlFor="invoice-month" className="text-sm font-medium opacity-75">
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

                    <Button
                        variant={isAllMonths ? "primary" : "secondary"}
                        onClick={handleShowAll}
                        className={isAllMonths ? "bg-brand px-4 text-white hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink" : "px-4"}
                    >
                        Tất cả hóa đơn
                    </Button>

                    <div className="flex items-center gap-2">
                        <label htmlFor="status" className="text-sm font-medium opacity-75">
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
                </div>

                <p className="text-xs font-medium opacity-70">
                    Đang xem:{" "}
                    <span className="font-semibold">
                        {isAllMonths ? "Tất cả hóa đơn" : formatMonth(month)}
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
                <EmptyState
                    icon={<InvoiceIcon className="h-6 w-6" />}
                    title={
                        isAllMonths
                            ? "Chưa có hóa đơn nào."
                            : `Không có hóa đơn cho ${formatMonth(month)}.`
                    }
                    description={
                        !isAllMonths && availableMonths.length > 0
                            ? `Bấm biểu tượng lịch để chọn tháng khác (gần nhất có hóa đơn: ${formatMonth(availableMonths[0])}) hoặc xem toàn bộ hóa đơn hiện có.`
                            : undefined
                    }
                    action={
                        !isAllMonths && availableMonths.length > 0 ? (
                            <Button onClick={handleShowAll}>Xem tất cả hóa đơn</Button>
                        ) : null
                    }
                />
            ) : (
                <ul className="space-y-3">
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
                                        <p className="text-base font-bold tracking-tight">{formatMonth(inv.month)}</p>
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
