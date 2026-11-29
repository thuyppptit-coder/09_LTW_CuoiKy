import useFetch from "../../hooks/useFetch";
import Badge from "../../components/Badge";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import { ContactIcon } from "../../components/Icons";

const Contacts = () => {
    const { data, loading, error } = useFetch("/contacts");
    const contacts = data?.data ?? [];

    if (loading) return <Spinner />;
    if (error) {
        return (
            <p className="rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                {error}
            </p>
        );
    }
    if (contacts.length === 0) {
        return (
            <EmptyState
                icon={<ContactIcon className="h-6 w-6" />}
                title="Chưa có liên hệ nào."
            />
        );
    }

    return (
        <ul className="space-y-3">
            {contacts.map((c) => (
                <li key={c._id} className="rounded-3xl bg-cream-card p-5 dark:bg-slate-900">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3.5">
                            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream text-ink dark:bg-slate-800 dark:text-slate-200">
                                <ContactIcon className="h-5 w-5" />
                            </span>
                            <div>
                                <p className="text-base font-bold tracking-tight tabular-nums">
                                    {c.fullName} · {c.phone}
                                </p>
                                {c.email && <p className="mt-0.5 text-sm opacity-70">{c.email}</p>}
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            {c.roomId && (
                                <span className="rounded-full bg-pastel-yellow/75 px-3 py-1 text-xs font-medium text-amber-950 dark:bg-amber-300/25 dark:text-amber-200">
                                    Phòng {c.roomId.name}
                                </span>
                            )}
                            <Badge color={c.status === "Mới" ? "blue" : "gray"}>{c.status}</Badge>
                        </div>
                    </div>

                    <p className="mt-3 rounded-2xl bg-cream/80 p-3.5 text-sm leading-relaxed dark:bg-slate-950/60">
                        {c.message}
                    </p>
                    <p className="mt-2.5 text-xs opacity-60 tabular-nums">
                        {new Date(c.createdAt).toLocaleString("vi-VN")}
                    </p>
                </li>
            ))}
        </ul>
    );
};

export default Contacts;
