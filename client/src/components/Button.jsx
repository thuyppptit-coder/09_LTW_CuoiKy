const styles = {
    primary:
        "bg-ink text-white hover:opacity-85 dark:bg-cream dark:text-ink dark:hover:opacity-90",
    secondary:
        "bg-transparent text-ink border border-ink/15 hover:bg-black/5 dark:text-slate-100 dark:border-white/15 dark:hover:bg-white/10",
    danger:
        "bg-rose-600 text-white hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-600",
};

const sizes = {
    md: "min-h-10 px-4 py-2",
    sm: "min-h-9 px-3.5 py-1.5",
};

const Button = ({ children, variant = "primary", size = "md", type = "button", disabled = false, className = "", ...rest }) => (
    <button
        type={type}
        disabled={disabled}
        className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-cream disabled:cursor-not-allowed disabled:opacity-50 dark:focus-visible:ring-cream dark:focus-visible:ring-offset-slate-950 ${sizes[size] ?? sizes.md} ${styles[variant] ?? styles.primary} ${className}`}
        {...rest}
    >
        {children}
    </button>
);

export default Button;
