const colors = {
    green: "bg-pastel-green/30 text-emerald-950 dark:bg-emerald-400/20 dark:text-emerald-200",
    yellow: "bg-pastel-yellow/70 text-amber-950 dark:bg-amber-300/25 dark:text-amber-200",
    pink: "bg-pastel-pink/70 text-pink-950 dark:bg-pink-300/25 dark:text-pink-200",
    blue: "bg-pastel-blue/70 text-slate-900 dark:bg-blue-300/25 dark:text-blue-200",
    red: "bg-rose-200/80 text-rose-950 dark:bg-rose-400/25 dark:text-rose-200",
    gray: "bg-black/10 text-ink/80 dark:bg-white/10 dark:text-slate-300",
};

const Badge = ({ children, color = "gray" }) => (
    <span className={`inline-flex items-center whitespace-nowrap rounded-md px-2.5 py-0.5 text-xs font-medium ${colors[color] ?? colors.gray}`}>
        {children}
    </span>
);

export default Badge;
