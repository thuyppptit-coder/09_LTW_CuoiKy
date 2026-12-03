const Spinner = ({ label = "Đang tải...", className = "" }) => (
    <div role="status" className={`inline-flex items-center gap-2.5 text-sm opacity-75 ${className}`}>
        <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
        <span>{label}</span>
    </div>
);

export default Spinner;
