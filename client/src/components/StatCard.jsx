const tones = {
    pink: "bg-pastel-pink text-ink dark:bg-pink-300/70 dark:text-ink",
    blue: "bg-pastel-blue text-ink dark:bg-blue-300/60 dark:text-ink",
    yellow: "bg-pastel-yellow text-ink dark:bg-yellow-300/70 dark:text-ink",
    green: "bg-pastel-green/35 text-ink dark:bg-emerald-300/60 dark:text-ink",
    red: "bg-rose-200/80 text-ink dark:bg-rose-300/60 dark:text-ink",
};

const StatCard = ({ label, value, hint, tone = "blue", icon = null }) => (
    <div
        className={`flex flex-col justify-between overflow-hidden rounded-3xl p-4 transition-colors desktop-fit:h-[104px] ${tones[tone] ?? tones.blue}`}
    >
        <div className="flex items-center justify-between gap-2">
            <p className="truncate text-sm font-medium opacity-75">{label}</p>
            {icon && (
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/55 text-ink">
                    {icon}
                </span>
            )}
        </div>
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
            <p className="whitespace-nowrap text-xl font-bold leading-none tracking-tight tabular-nums lg:text-[22px] xl:text-2xl">
                {value}
            </p>
            {hint && <p className="shrink-0 text-xs opacity-70">{hint}</p>}
        </div>
    </div>
);

export default StatCard;
