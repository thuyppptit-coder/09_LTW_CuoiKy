const FIELDS = [
    ["minPrice", "Giá từ (đ)"],
    ["maxPrice", "Giá đến (đ)"],
    ["minArea", "Diện tích từ (m²)"],
    ["maxArea", "Diện tích đến (m²)"],
];

const RoomFilterBar = ({ filters, onChange }) => (
    <form
        className="mb-6 grid gap-4 rounded-3xl bg-cream-card p-5 sm:grid-cols-2 lg:grid-cols-4 dark:bg-slate-900"
        onSubmit={(e) => e.preventDefault()}
    >
        {FIELDS.map(([name, label]) => (
            <div key={name}>
                <label htmlFor={name} className="mb-1.5 block text-xs font-medium uppercase tracking-wide opacity-70">
                    {label}
                </label>
                <input
                    id={name}
                    name={name}
                    type="number"
                    min="0"
                    value={filters[name]}
                    onChange={(e) => onChange(name, e.target.value)}
                    className="min-h-10 w-full rounded-xl border border-black/10 bg-white/70 px-4 py-2.5 text-sm text-ink tabular-nums transition-colors placeholder:text-ink/40 focus:outline-none focus:ring-2 focus:ring-ink/20 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:ring-white/20"
                />
            </div>
        ))}
    </form>
);

export default RoomFilterBar;
