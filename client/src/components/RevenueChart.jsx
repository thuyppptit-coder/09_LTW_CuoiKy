import { formatMoney } from "../utils/invoiceStatus";

const RevenueChart = ({ months }) => {
    const max = Math.max(...months.map((m) => m.revenue), 0);

    return (
        <div className="flex h-44 w-full items-stretch gap-1.5 overflow-x-auto rounded-2xl bg-cream/70 p-3 desktop-fit:h-full desktop-fit:min-h-0 desktop-fit:flex-1 dark:bg-slate-950/60">
            {months.map((m) => {
                const hasValue = m.revenue > 0;
                const height = max === 0 || !hasValue ? 6 : Math.max((m.revenue / max) * 100, 12);
                return (
                    <div key={m.month} className="flex min-w-5 flex-1 flex-col items-center gap-1">
                        <div className="relative min-h-0 w-full flex-1">
                            <div
                                className={`absolute inset-x-0 bottom-0 rounded-t-xl transition-colors ${
                                    hasValue
                                        ? "bg-pastel-green hover:opacity-85 dark:bg-pastel-green/80"
                                        : "bg-black/10 dark:bg-white/10"
                                }`}
                                style={{ height: `${height}%` }}
                                title={`${m.month}: ${formatMoney(m.revenue)}`}
                            />
                        </div>
                        <span className="shrink-0 text-[11px] opacity-65 tabular-nums">
                            T{Number(m.month.slice(5))}
                        </span>
                    </div>
                );
            })}
        </div>
    );
};

export default RevenueChart;
