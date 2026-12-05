import { useMemo, useState } from "react";
import { Clock } from "lucide-react";
import useFetch from "../../hooks/useFetch";
import Spinner from "../../components/Spinner";
import Badge from "../../components/Badge";
import { formatMoney, formatMonth } from "../../utils/format";

const FILTER_TABS = [
    { key: "all", label: "Tất cả" },
    { key: "contract", label: "Hợp đồng" },
    { key: "invoice", label: "Hóa đơn" },
    { key: "repair", label: "Sửa chữa" },
];

const TYPE_BADGE = {
    contract: { label: "Hợp đồng", color: "blue" },
    invoice: { label: "Hóa đơn", color: "green" },
    repair: { label: "Sửa chữa", color: "yellow" },
};

const ActivityHistory = () => {
    const [filter, setFilter] = useState("all");
    const { data: nonRenewalData, loading: nrLoading } = useFetch("/non-renewal-requests/mine");
    const { data: repairsData, loading: repLoading } = useFetch("/repairs/mine");
    const { data: invoicesData, loading: invLoading } = useFetch("/invoices/mine?month=all&limit=50");

    const activities = useMemo(() => {
        const items = [];

        for (const req of nonRenewalData?.data ?? []) {
            const roomName = req.roomId?.name ? ` (Phòng ${req.roomId.name})` : "";
            const statusText =
                req.status === "acknowledged"
                    ? req.autoAcknowledged
                        ? "Hệ thống tự động xác nhận yêu cầu không gia hạn"
                        : "Chủ trọ đã xác nhận yêu cầu không gia hạn"
                    : req.status === "withdrawn"
                      ? "Bạn đã rút lại yêu cầu không gia hạn"
                      : "Bạn đã gửi yêu cầu không gia hạn";
            items.push({
                id: `nr-${req._id}`,
                type: "contract",
                title: `${statusText}${roomName}`,
                detail: req.reason ? `Lý do: ${req.reason}` : "",
                at: req.updatedAt || req.requestedAt || req.createdAt,
            });
        }

        for (const rep of repairsData?.repairs ?? []) {
            const roomName = rep.roomId?.name ? ` · Phòng ${rep.roomId.name}` : "";
            const stateText =
                rep.status === "done"
                    ? "Đã sửa xong"
                    : rep.status === "in_progress"
                      ? "Chủ trọ đang sửa"
                      : "Đã gửi báo hỏng";
            items.push({
                id: `rep-${rep._id}`,
                type: "repair",
                title: `${stateText}: ${rep.title}`,
                detail: `${rep.description || ""}${roomName}`.replace(/^ · /, ""),
                at: rep.updatedAt || rep.createdAt,
            });
        }

        for (const inv of invoicesData?.invoices ?? []) {
            const isPaid = inv.status === "paid";
            items.push({
                id: `inv-${inv._id}`,
                type: "invoice",
                title: `${isPaid ? "Đã thanh toán hóa đơn" : "Có hóa đơn mới"} ${formatMonth(inv.month)}`,
                detail: `Tổng tiền: ${formatMoney(inv.total)}${inv.roomId?.name ? ` · Phòng ${inv.roomId.name}` : ""}`,
                at: inv.updatedAt || inv.createdAt,
            });
        }

        return items
            .filter((item) => item.at)
            .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
    }, [nonRenewalData, repairsData, invoicesData]);

    const visible = useMemo(
        () => (filter === "all" ? activities : activities.filter((item) => item.type === filter)),
        [activities, filter]
    );

    const loading = nrLoading && repLoading && invLoading;

    return (
        <div className="space-y-6">
            <section className="rounded-3xl border border-black/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-slate-900">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-soft text-brand dark:bg-emerald-500/20 dark:text-emerald-300">
                            <Clock className="h-5 w-5" />
                        </span>
                        <div>
                            <h2 className="text-lg font-bold tracking-tight">Lịch sử hoạt động</h2>
                            <p className="text-xs text-ink/60 dark:text-slate-400">
                                Theo dõi các mốc hợp đồng, hóa đơn và yêu cầu sửa chữa của bạn
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {FILTER_TABS.map((tab) => {
                            const active = filter === tab.key;
                            return (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => setFilter(tab.key)}
                                    className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                        active
                                            ? "border-brand bg-brand text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-ink"
                                            : "border-black/10 bg-cream/70 text-ink/80 hover:border-brand/40 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {loading ? (
                    <Spinner />
                ) : visible.length === 0 ? (
                    <p className="rounded-2xl border border-black/5 bg-cream/60 px-4 py-5 text-center text-sm text-ink/65 dark:border-white/10 dark:bg-slate-800/50 dark:text-slate-400">
                        Chưa có hoạt động nào.
                    </p>
                ) : (
                    <ol className="relative space-y-5 border-l-2 border-brand/20 pl-6 dark:border-emerald-400/25">
                        {visible.map((act) => {
                            const badge = TYPE_BADGE[act.type];
                            return (
                                <li key={act.id} className="relative">
                                    <span className="absolute -left-[29px] top-1.5 h-3 w-3 rounded-full bg-brand ring-4 ring-white dark:bg-emerald-400 dark:ring-slate-900" />
                                    <div className="flex flex-wrap items-start justify-between gap-2 rounded-2xl border border-black/5 bg-cream/60 px-4 py-3 dark:border-white/10 dark:bg-slate-950/50">
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-semibold leading-snug text-ink dark:text-slate-100">
                                                {act.title}
                                            </p>
                                            {act.detail && (
                                                <p className="mt-1 text-xs text-ink/70 dark:text-slate-400">
                                                    {act.detail}
                                                </p>
                                            )}
                                            <p className="mt-1.5 text-[11px] text-ink/55 tabular-nums dark:text-slate-400">
                                                {new Date(act.at).toLocaleString("vi-VN")}
                                            </p>
                                        </div>
                                        <Badge color={badge.color}>{badge.label}</Badge>
                                    </div>
                                </li>
                            );
                        })}
                    </ol>
                )}
            </section>
        </div>
    );
};

export default ActivityHistory;
