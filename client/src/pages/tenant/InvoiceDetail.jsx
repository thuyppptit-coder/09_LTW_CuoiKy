import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import useFetch from "../../hooks/useFetch";
import Badge from "../../components/Badge";
import Spinner from "../../components/Spinner";
import { ChevronLeftIcon } from "../../components/Icons";
import { formatMoney, formatMonth, formatDate } from "../../utils/format";
import { INVOICE_LABELS, INVOICE_COLORS } from "../../utils/tenantInvoiceStatus";

const POLL_INTERVAL_MS = 15000;

const InvoiceDetail = () => {
    const { id } = useParams();
    const { data, loading, error, refetch } = useFetch(`/invoices/${id}`);
    const [now] = useState(() => Date.now());
    const inv = data?.invoice;
    const isUnpaid = inv?.status === "issued";

    // Tự đồng bộ trạng thái ngay khi chủ trọ xác nhận đã thu tiền
    useEffect(() => {
        if (!isUnpaid) return undefined;

        const handleFocus = () => refetch();
        const handleVisibility = () => {
            if (document.visibilityState === "visible") refetch();
        };
        const timer = window.setInterval(() => {
            if (document.visibilityState === "visible") refetch();
        }, POLL_INTERVAL_MS);

        window.addEventListener("focus", handleFocus);
        document.addEventListener("visibilitychange", handleVisibility);

        return () => {
            window.clearInterval(timer);
            window.removeEventListener("focus", handleFocus);
            document.removeEventListener("visibilitychange", handleVisibility);
        };
    }, [isUnpaid, refetch]);

    if (loading && !inv) return <Spinner />;
    if (error && !inv) {
        return (
            <div className="rounded-3xl border border-black/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-slate-900">
                <p className="mb-4 text-sm text-rose-700 dark:text-rose-300">{error}</p>
                <Link
                    to="/tenant/invoices"
                    className="inline-flex min-h-10 items-center rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink"
                >
                    Quay lại danh sách
                </Link>
            </div>
        );
    }

    if (!inv) return null;

    const electricUsed = inv.electricNew - inv.electricOld;
    const waterUsed = inv.waterNew - inv.waterOld;
    const isOverdue = isUnpaid && inv.dueDate && new Date(inv.dueDate).getTime() < now;

    const lines = [
        { name: "Tiền phòng", detail: "", amount: inv.roomFee },
        {
            name: "Tiền điện",
            detail: `${inv.electricOld} → ${inv.electricNew} (${electricUsed} số × ${formatMoney(inv.electricPrice)})`,
            amount: inv.electricFee,
        },
        {
            name: "Tiền nước",
            detail: `${inv.waterOld} → ${inv.waterNew} (${waterUsed} số × ${formatMoney(inv.waterPrice)})`,
            amount: inv.waterFee,
        },
        { name: "Phí dịch vụ", detail: "", amount: inv.serviceFee },
    ];

    return (
        <div className="max-w-2xl space-y-5">
            <div>
                <Link
                    to="/tenant/invoices"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-brand shadow-xs transition-colors hover:bg-brand-soft dark:border-white/10 dark:bg-slate-900 dark:text-emerald-400"
                >
                    <ChevronLeftIcon className="h-4 w-4" />
                    <span>Danh sách hóa đơn</span>
                </Link>
            </div>

            <article className="overflow-hidden rounded-3xl border border-black/10 bg-white shadow-xs dark:border-white/10 dark:bg-slate-900">
                <header className="border-b border-black/5 bg-gradient-to-br from-white via-cream to-brand-soft/80 p-6 text-ink dark:border-white/10 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/40 dark:text-slate-100">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-brand dark:text-emerald-400">
                                Biên nhận hóa đơn
                            </p>
                            <h2 className="mt-1 text-2xl font-bold tracking-tight">
                                Hóa đơn {formatMonth(inv.month)}
                            </h2>
                            <p className="mt-0.5 text-sm text-ink/70 dark:text-slate-300">
                                Phòng {inv.roomId?.name || "—"}
                                {inv.roomId?.buildingId?.name ? ` · ${inv.roomId.buildingId.name}` : ""}
                            </p>
                        </div>
                        <Badge color={INVOICE_COLORS[inv.status]}>{INVOICE_LABELS[inv.status]}</Badge>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-ink/75 dark:text-slate-300">
                        <span>
                            Hạn thanh toán:{" "}
                            <strong className="tabular-nums">
                                {inv.dueDate ? formatDate(inv.dueDate) : "Chưa cập nhật"}
                            </strong>
                        </span>
                        {isOverdue && (
                            <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                                Đã quá hạn
                            </span>
                        )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 border-t border-black/10 pt-4 dark:border-white/10">
                        <span className="text-sm font-medium text-ink/75 dark:text-slate-300">Tổng thanh toán</span>
                        <span className="text-3xl font-extrabold tracking-tight text-brand tabular-nums sm:text-4xl dark:text-emerald-400">
                            {formatMoney(inv.total)}
                        </span>
                    </div>
                </header>

                <div className="space-y-5 p-6">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <caption className="sr-only">Chi tiết các khoản trong hóa đơn</caption>
                            <thead>
                                <tr className="border-b border-black/10 text-xs uppercase tracking-wide opacity-60 dark:border-white/10">
                                    <th className="pb-3 pr-3 font-medium">Khoản</th>
                                    <th className="px-3 pb-3 font-medium">Cách tính</th>
                                    <th className="pb-3 pl-3 text-right font-medium">Thành tiền</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-black/10 dark:divide-white/10">
                                {lines.map((line) => (
                                    <tr key={line.name}>
                                        <td className="whitespace-nowrap py-3.5 pr-3 font-medium">{line.name}</td>
                                        <td className="px-3 py-3.5 text-xs opacity-70 tabular-nums">{line.detail || "—"}</td>
                                        <td className="whitespace-nowrap py-3.5 pl-3 text-right font-semibold tabular-nums">
                                            {formatMoney(line.amount)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr className="border-t-2 border-dashed border-black/15 text-base font-bold dark:border-white/15">
                                    <td className="pt-4 pr-3" colSpan="2">Tổng cộng</td>
                                    <td className="whitespace-nowrap pt-4 pl-3 text-right tabular-nums">
                                        {formatMoney(inv.total)}
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    {inv.status === "paid" && (
                        <div className="rounded-2xl bg-brand-soft/80 p-4 text-sm text-brand dark:bg-emerald-500/20 dark:text-emerald-200">
                            <p className="font-semibold">Hóa đơn đã được thanh toán</p>
                            {inv.paidAt && (
                                <p className="mt-1 text-xs opacity-80 tabular-nums">
                                    Chủ trọ xác nhận đã thu ngày {formatDate(inv.paidAt)}.
                                </p>
                            )}
                        </div>
                    )}
                </div>
            </article>
        </div>
    );
};

export default InvoiceDetail;
