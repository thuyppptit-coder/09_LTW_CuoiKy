const InputField = ({ label, name, error, className = "", ...rest }) => (
    <div className="mb-4">
        <label htmlFor={name} className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
            {label}
        </label>
        <input
            id={name}
            name={name}
            className={`min-h-10 w-full rounded-xl border bg-white/70 px-4 py-2.5 text-sm text-ink transition-colors placeholder:text-ink/40 focus:outline-none focus:ring-2 dark:bg-slate-900/70 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                error
                    ? "border-rose-500 focus:ring-rose-500/20"
                    : "border-black/10 focus:ring-ink/20 dark:border-white/10 dark:focus:ring-white/20"
            } ${className}`}
            {...rest}
        />
        {error && <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
);

export default InputField;
