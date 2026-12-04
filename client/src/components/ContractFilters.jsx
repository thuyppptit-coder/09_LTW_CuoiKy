const INPUT_CLASS =
    "min-h-10 rounded-xl border border-black/10 bg-white/70 px-4 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-ink/20 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:ring-white/20";

const ContractFilters = ({ status, search, onStatusChange, onSearchChange }) => (
    <div className="mb-4 flex flex-wrap gap-3 rounded-3xl bg-cream-card p-4 dark:bg-slate-900">
        <div className="flex flex-1 flex-wrap items-center gap-2">
            <label htmlFor="contractStatus" className="text-sm font-medium opacity-75">Trạng thái:</label>
            <select id="contractStatus" value={status} onChange={(event) => onStatusChange(event.target.value)} className={INPUT_CLASS}>
                <option value="">Tất cả</option>
                <option value="active">Đang hiệu lực</option>
                <option value="expired">Đã hết hạn</option>
                <option value="ended">Đã kết thúc</option>
            </select>
        </div>
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <label htmlFor="contractSearch" className="text-sm font-medium opacity-75">Tìm kiếm:</label>
            <input
                id="contractSearch"
                type="search"
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="Tên phòng hoặc người thuê"
                className={`${INPUT_CLASS} min-w-0 flex-1`}
            />
        </div>
    </div>
);

export default ContractFilters;
