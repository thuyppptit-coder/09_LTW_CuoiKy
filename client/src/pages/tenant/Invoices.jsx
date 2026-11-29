import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import useFetch from "../../hooks/useFetch";
import Badge from "../../components/Badge";
import Pagination from "../../components/Pagination";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import { InvoiceIcon, ChevronRightIcon } from "../../components/Icons";
import { formatMoney, formatMonth } from "../../utils/format";
import { INVOICE_LABELS, INVOICE_COLORS } from "../../utils/tenantInvoiceStatus";

const Invoices = () => {
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);

    const path = useMemo(() => {
        const query = new URLSearchParams({ page, limit: 6 });
        if (status) query.set("status", status);
        return `/invoices/mine?${query}`;
    }, [status, page]);

    const { data, loading, error } = useFetch(path);
    const invoices = data?.invoices ?? [];

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-cream-card px-5 py-4 dark:bg-slate-900">
                <div className="flex flex-wrap items-center gap-3">
                    <label htmlFor="status" className="text-sm font-medium opacity-75">
                        Trạng thái:
                    </label>
                    <select
                        id="status"
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value);
                            setPage(1);
                        }}
                        className="min-h-10 rounded-xl border border-black/10 bg-white/70 px-4 py-2 text-sm text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-ink/20 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:ring-white/20"
                    >
                        <option value="">Tất cả</option>
                        {Object.entries(INVOICE_LABELS).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                        ))}
                    </select>
                </div>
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
                    title="Chưa có hóa đơn nào."
                />
            ) : (
                <ul className="space-y-3">
                    {invoices.map((inv) => (
                        <li key={inv._id}>
                            <Link
                                to={`/tenant/invoices/${inv._id}`}
                                className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-cream-card p-5 transition-colors hover:bg-pastel-blue/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30 dark:bg-slate-900 dark:hover:bg-slate-800"
                            >
                                <div className="flex items-center gap-3.5">
                                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream text-ink dark:bg-slate-800 dark:text-slate-200">
                                        <InvoiceIcon className="h-5 w-5" />
                                    </span>
                                    <div>
                                        <p className="text-base font-bold tracking-tight">{formatMonth(inv.month)}</p>
                                        <p className="text-sm opacity-70">Phòng {inv.roomId?.name}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="text-right">
                                        <p className="text-lg font-bold tabular-nums">{formatMoney(inv.total)}</p>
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
