import { EmptyIcon } from "./Icons";

const EmptyState = ({ icon, title = "Không có dữ liệu", description = "", action = null }) => (
    <div className="flex flex-col items-center justify-center rounded-3xl bg-cream-card p-8 text-center dark:bg-slate-900">
        <span className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-cream text-ink/60 dark:bg-slate-800 dark:text-slate-300">
            {icon || <EmptyIcon className="h-6 w-6" />}
        </span>
        <p className="text-base font-semibold text-ink dark:text-slate-100">{title}</p>
        {description && (
            <p className="mt-1 max-w-md text-sm opacity-70">{description}</p>
        )}
        {action && <div className="mt-4">{action}</div>}
    </div>
);

export default EmptyState;
