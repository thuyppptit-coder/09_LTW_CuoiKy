import MoneyInput from "./MoneyInput";

const FIELDS = [
    ["minPrice", "Giá từ (đ)", "money"],
    ["maxPrice", "Giá đến (đ)", "money"],
    ["minArea", "Diện tích từ (m²)", "number"],
    ["maxArea", "Diện tích đến (m²)", "number"],
];

const inputClass = "min-h-10 w-full rounded-xl border border-black/10 bg-cream/60 px-4 py-2.5 text-sm text-ink tabular-nums transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/25 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:ring-white/20";

const RoomFilterBar = ({ filters, onChange, errors = {}, buildings = [] }) => (
    <form
        className="mb-6 grid gap-4 rounded-3xl border border-black/10 bg-white p-5 shadow-xs sm:grid-cols-2 lg:grid-cols-4 dark:border-white/10 dark:bg-slate-900"
        onSubmit={(e) => e.preventDefault()}
    >
        {FIELDS.map(([name, label, type]) => (
            <div key={name}>
                <label htmlFor={name} className="mb-1.5 block text-xs font-medium uppercase tracking-wide opacity-70">
                    {label}
                </label>
                {type === "money" ? (
                    <MoneyInput
                        id={name}
                        name={name}
                        value={filters[name]}
                        onChange={(value) => onChange(name, value)}
                        className={inputClass}
                        aria-invalid={Boolean(errors.price)}
                    />
                ) : (
                    <input
                        id={name}
                        name={name}
                        type="number"
                        min="0"
                        value={filters[name]}
                        onChange={(e) => onChange(name, e.target.value)}
                        className={inputClass}
                        aria-invalid={Boolean(errors.area)}
                    />
                )}
                {name === "maxPrice" && errors.price && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.price}</p>
                )}
                {name === "maxArea" && errors.area && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.area}</p>
                )}
            </div>
        ))}
        <div>
            <label htmlFor="buildingId" className="mb-1.5 block text-xs font-medium uppercase tracking-wide opacity-70">
                Dãy trọ
            </label>
            <select id="buildingId" value={filters.buildingId} onChange={(e) => onChange("buildingId", e.target.value)} className={inputClass}>
                <option value="">Tất cả dãy trọ</option>
                {buildings.map((building) => <option key={building._id} value={building._id}>{building.name}</option>)}
            </select>
        </div>
        <div>
            <label htmlFor="region" className="mb-1.5 block text-xs font-medium uppercase tracking-wide opacity-70">
                Khu vực
            </label>
            <input id="region" value={filters.region} onChange={(e) => onChange("region", e.target.value)} className={inputClass} placeholder="Tìm trong địa chỉ" />
        </div>
        <div>
            <label htmlFor="sortPrice" className="mb-1.5 block text-xs font-medium uppercase tracking-wide opacity-70">
                Sắp xếp giá
            </label>
            <select id="sortPrice" value={filters.sortPrice} onChange={(e) => onChange("sortPrice", e.target.value)} className={inputClass}>
                <option value="">Mặc định</option>
                <option value="asc">Giá tăng dần</option>
                <option value="desc">Giá giảm dần</option>
            </select>
        </div>
    </form>
);

export default RoomFilterBar;
