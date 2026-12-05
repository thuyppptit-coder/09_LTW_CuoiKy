import { useState } from "react";
import { Link } from "react-router-dom";
import useFetch from "../../hooks/useFetch";
import { useDebounce } from "../../hooks/useDebounce";
import StatCard from "../../components/StatCard";
import RevenueChart from "../../components/RevenueChart";
import Badge from "../../components/Badge";
import Spinner from "../../components/Spinner";
import { WalletIcon, AlertIcon, RoomIcon } from "../../components/Icons";
import { STATUS_LABELS, STATUS_COLORS, formatMoney } from "../../utils/invoiceStatus";
import { formatDate } from "../../utils/format";

const DONUT_RADIUS = 54;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

const RoomDonut = ({ rooms }) => {
    const total = rooms.available + rooms.occupied + rooms.maintenance;
    const segments = [
        { key: "available", label: "Trống", count: rooms.available, color: "#8aa860", dot: "bg-pastel-green" },
        { key: "occupied", label: "Đang thuê", count: rooms.occupied, color: "#f5d86a", dot: "bg-pastel-yellow" },
        { key: "maintenance", label: "Đang sửa", count: rooms.maintenance, color: "#f4b9d6", dot: "bg-pastel-pink" },
    ];

    let offset = 0;
    const arcs = segments.map((seg) => {
        const length = total > 0 ? (seg.count / total) * DONUT_CIRCUMFERENCE : 0;
        const arc = { ...seg, length, offset };
        offset += length;
        return arc;
    });

    return (
        <section className="flex min-h-0 flex-col overflow-hidden rounded-3xl bg-cream-card p-4 dark:bg-slate-900">
            <h2 className="shrink-0 text-base font-bold tracking-tight">Tình trạng phòng</h2>
            <div className="mt-2 flex min-h-0 flex-1 flex-col items-center justify-center gap-3 overflow-y-auto sm:flex-row">
                <div className="relative h-[120px] w-[120px] shrink-0">
                    <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90" role="img" aria-label={`Tổng ${total} phòng`}>
                        <circle
                            cx="80"
                            cy="80"
                            r={DONUT_RADIUS}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="22"
                            className="text-black/10 dark:text-white/10"
                        />
                        {total > 0 &&
                            arcs.map((arc) =>
                                arc.length > 0 ? (
                                    <circle
                                        key={arc.key}
                                        cx="80"
                                        cy="80"
                                        r={DONUT_RADIUS}
                                        fill="none"
                                        stroke={arc.color}
                                        strokeWidth="22"
                                        strokeDasharray={`${arc.length} ${DONUT_CIRCUMFERENCE - arc.length}`}
                                        strokeDashoffset={-arc.offset}
                                    />
                                ) : null
                            )}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-2xl font-bold tracking-tight tabular-nums">{total}</span>
                        <span className="text-[11px] opacity-70">phòng</span>
                    </div>
                </div>

                <ul className="w-full min-w-0 flex-1 space-y-1.5 text-sm">
                    {segments.map((seg) => (
                        <li
                            key={seg.key}
                            className="flex items-center justify-between gap-2 rounded-xl bg-cream/80 px-3 py-1.5 dark:bg-slate-950/60"
                        >
                            <span className="flex items-center gap-2 opacity-80">
                                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${seg.dot}`} />
                                <span className="truncate">{seg.label}</span>
                            </span>
                            <strong className="font-bold tabular-nums">{seg.count}</strong>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
};

const Dashboard = () => {
    const [yearInput, setYearInput] = useState(() => String(new Date().getFullYear()));
    // Chờ người dùng gõ xong và chỉ gọi API khi năm hợp lệ
    const year = useDebounce(yearInput, 500);
    const isValidYear = /^\d{4}$/.test(year) && Number(year) >= 2000 && Number(year) <= 2100;

    const summary = useFetch("/stats/summary");
    const overdue = useFetch("/stats/overdue");
    const revenue = useFetch(isValidYear ? `/stats/revenue?year=${year}` : null);
    const shownYear = revenue.data?.year ?? "—";
    const recentInvoices = useFetch("/invoices?page=1&limit=5");

    const rooms = summary.data?.rooms ?? { available: 0, occupied: 0, maintenance: 0 };
    const overdueList = overdue.data?.overdue ?? [];
    const months = revenue.data?.months ?? [];
    const invoiceRows = (recentInvoices.data?.invoices ?? []).slice(0, 4);
    const visibleOverdue = overdueList.slice(0, 3);

    const totalRooms = rooms.available + rooms.occupied + rooms.maintenance;
    const totalDebt = overdueList.reduce((sum, item) => sum + Number(item.totalDebt || 0), 0);
    const lateRooms = overdueList.filter((item) => item.overdueCount > 0).length;
    const error = summary.error || overdue.error || revenue.error || recentInvoices.error;

    return (
        <div className="flex flex-col gap-4 desktop-fit:min-h-0 desktop-fit:flex-1 desktop-fit:overflow-hidden">
            {error && (
                <p className="shrink-0 rounded-2xl bg-rose-200/70 px-4 py-2 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                    {error}
                </p>
            )}

            <div className="grid shrink-0 gap-4 sm:grid-cols-3">
                <StatCard
                    label="Doanh thu đã thu"
                    value={formatMoney(revenue.data?.totalRevenue)}
                    hint={`Năm ${shownYear}`}
                    tone="pink"
                    icon={<WalletIcon className="h-4 w-4" />}
                />
                <StatCard
                    label="Đang nợ"
                    value={formatMoney(totalDebt)}
                    hint={`${summary.data?.overdueRooms ?? overdueList.length} phòng${lateRooms > 0 ? `, ${lateRooms} quá hạn` : ""}`}
                    tone="blue"
                    icon={<AlertIcon className="h-4 w-4" />}
                />
                <StatCard
                    label="Phòng trống"
                    value={rooms.available}
                    hint={`/ ${totalRooms} phòng`}
                    tone="yellow"
                    icon={<RoomIcon className="h-4 w-4" />}
                />
            </div>

            <div className="grid gap-4 desktop-fit:min-h-0 desktop-fit:flex-1 lg:grid-cols-5">
                <div className="grid min-h-0 gap-4 desktop-fit:grid-rows-2 lg:col-span-2">
                    <RoomDonut rooms={rooms} />

                    <section className="flex min-h-0 flex-col overflow-hidden rounded-3xl bg-cream-card p-4 dark:bg-slate-900">
                        <div className="mb-2 flex shrink-0 items-center justify-between gap-2">
                            <h2 className="text-base font-bold tracking-tight">Phòng đang nợ</h2>
                            {overdueList.length > 0 && <Badge color="red">{overdueList.length} phòng</Badge>}
                        </div>

                        <div className="min-h-0 flex-1 overflow-y-auto">
                            {overdue.loading ? (
                                <Spinner />
                            ) : overdueList.length === 0 ? (
                                <p className="py-4 text-sm opacity-70">Không có phòng nào nợ tiền.</p>
                            ) : (
                                <>
                                    <ul className="divide-y divide-black/10 text-sm dark:divide-white/10">
                                        {visibleOverdue.map((item) => (
                                            <li key={item.roomId} className="flex items-center justify-between gap-2 py-2">
                                                <div className="min-w-0">
                                                    <p className="flex items-center gap-2 font-semibold">
                                                        <span className="truncate">Phòng {item.roomName ?? "—"}</span>
                                                        {item.overdueCount > 0 && <Badge color="red">Quá hạn</Badge>}
                                                    </p>
                                                    <p className="truncate text-xs opacity-70 tabular-nums">
                                                        {item.invoiceCount} tháng ({item.months.join(", ")})
                                                        {item.earliestDue ? `, hạn sớm nhất ${formatDate(item.earliestDue)}` : ""}
                                                    </p>
                                                </div>
                                                <span className="shrink-0 font-bold text-rose-700 tabular-nums dark:text-rose-300">
                                                    {formatMoney(item.totalDebt)}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                    {overdueList.length > 3 && (
                                        <Link
                                            to="/owner/invoices"
                                            className="mt-1 inline-flex min-h-10 items-center text-xs font-semibold underline underline-offset-4 opacity-80 transition-colors hover:opacity-100"
                                        >
                                            Xem tất cả
                                        </Link>
                                    )}
                                </>
                            )}
                        </div>
                    </section>
                </div>

                <div className="grid min-h-0 gap-4 desktop-fit:grid-rows-2 lg:col-span-3">
                    <section className="flex min-h-0 flex-col overflow-hidden rounded-3xl bg-cream-card p-4 dark:bg-slate-900">
                        <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-baseline gap-2">
                                <h2 className="text-base font-bold tracking-tight">Doanh thu năm {shownYear}</h2>
                                <span className="text-xs font-semibold text-pastel-green tabular-nums">
                                    {formatMoney(revenue.data?.totalRevenue)}
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                <label htmlFor="year" className="text-xs font-medium opacity-75">Năm:</label>
                                <input
                                    id="year"
                                    type="number"
                                    min="2000"
                                    max="2100"
                                    value={yearInput}
                                    onChange={(e) => setYearInput(e.target.value)}
                                    className="min-h-10 w-24 rounded-xl border border-black/10 bg-white/70 px-3 py-1.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-ink/20 dark:border-white/10 dark:bg-slate-950/70"
                                />
                            </div>
                        </div>

                        <div className="desktop-fit:flex desktop-fit:min-h-0 desktop-fit:flex-1 desktop-fit:flex-col">
                            {revenue.loading ? (
                                <div className="flex h-44 items-center justify-center desktop-fit:h-full desktop-fit:flex-1">
                                    <Spinner />
                                </div>
                            ) : (
                                <RevenueChart months={months} />
                            )}
                        </div>
                    </section>

                    <section className="flex min-h-0 flex-col overflow-hidden rounded-3xl bg-cream-card p-4 dark:bg-slate-900">
                        <div className="mb-2 flex shrink-0 items-center justify-between gap-2">
                            <h2 className="text-base font-bold tracking-tight">Hóa đơn gần đây</h2>
                            <Link
                                to="/owner/invoices"
                                className="inline-flex min-h-10 items-center rounded-full px-3 text-xs font-medium opacity-75 transition-colors hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
                            >
                                Xem tất cả
                            </Link>
                        </div>

                        <div className="min-h-0 flex-1 overflow-x-auto overflow-y-auto">
                            {recentInvoices.loading ? (
                                <Spinner />
                            ) : invoiceRows.length === 0 ? (
                                <p className="py-3 text-sm opacity-70">Chưa có hóa đơn nào.</p>
                            ) : (
                                <table className="w-full text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-black/10 text-xs uppercase tracking-wide opacity-60 dark:border-white/10">
                                            <th className="pb-2 pr-3 font-medium">Phòng</th>
                                            <th className="px-3 pb-2 font-medium">Tháng</th>
                                            <th className="px-3 pb-2 text-right font-medium">Tổng tiền</th>
                                            <th className="pb-2 pl-3 text-right font-medium">Trạng thái</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-black/10 dark:divide-white/10">
                                        {invoiceRows.map((inv) => (
                                            <tr key={inv._id} className="transition-colors hover:bg-black/5 dark:hover:bg-white/5">
                                                <td className="whitespace-nowrap py-2 pr-3 font-medium">
                                                    Phòng {inv.roomId?.name ?? "—"}
                                                </td>
                                                <td className="whitespace-nowrap px-3 py-2 opacity-75 tabular-nums">
                                                    {inv.month}
                                                </td>
                                                <td className="whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums">
                                                    {formatMoney(inv.total)}
                                                </td>
                                                <td className="py-2 pl-3 text-right">
                                                    <Badge color={STATUS_COLORS[inv.status]}>
                                                        {STATUS_LABELS[inv.status]}
                                                    </Badge>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;