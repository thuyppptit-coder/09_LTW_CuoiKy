import { useState } from "react";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import Button from "../../components/Button";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import BuildingFormModal from "../../components/BuildingFormModal";
import { BuildingIcon } from "../../components/Icons";

const ICON_TONES = [
    "bg-pastel-pink text-ink dark:bg-pink-300/70",
    "bg-pastel-blue text-ink dark:bg-blue-300/60",
    "bg-pastel-yellow text-ink dark:bg-yellow-300/70",
];

const Buildings = () => {
    const { data, loading, error, refetch } = useFetch("/buildings");
    const [editing, setEditing] = useState(undefined);
    const [actionError, setActionError] = useState("");
    const buildings = data?.data ?? [];

    const handleSave = async (values) => {
        if (editing) await api(`/buildings/${editing._id}`, { method: "PUT", body: values });
        else await api("/buildings", { method: "POST", body: values });
        setEditing(undefined);
        refetch();
    };

    const handleDelete = async (building) => {
        if (!window.confirm(`Xóa dãy trọ "${building.name}"?`)) return;
        setActionError("");
        try {
            await api(`/buildings/${building._id}`, { method: "DELETE" });
            refetch();
        } catch (err) {
            setActionError(err.message);
        }
    };

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-cream-card px-5 py-4 dark:bg-slate-900">
                <p className="text-sm font-medium opacity-75 tabular-nums">
                    Tổng cộng {buildings.length} dãy trọ
                </p>
                <Button onClick={() => setEditing(null)}>Thêm dãy trọ</Button>
            </div>

            {(error || actionError) && (
                <p className="rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                    {error || actionError}
                </p>
            )}

            {loading ? (
                <Spinner />
            ) : buildings.length === 0 ? (
                <EmptyState
                    icon={<BuildingIcon className="h-6 w-6" />}
                    title="Chưa có dãy trọ nào."
                    description="Thêm dãy trọ đầu tiên để bắt đầu quản lý phòng và hóa đơn."
                />
            ) : (
                <ul className="grid gap-5 md:grid-cols-2">
                    {buildings.map((b, idx) => (
                        <li key={b._id} className="flex flex-col justify-between rounded-3xl bg-cream-card p-6 dark:bg-slate-900">
                            <div>
                                <div className="flex items-start gap-3.5">
                                    <span
                                        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${ICON_TONES[idx % ICON_TONES.length]}`}
                                    >
                                        <BuildingIcon className="h-5 w-5" />
                                    </span>
                                    <div className="min-w-0">
                                        <h2 className="text-xl font-bold tracking-tight">{b.name}</h2>
                                        <p className="mt-0.5 text-sm opacity-70">{b.address}</p>
                                    </div>
                                </div>

                                <div className="mt-5 grid grid-cols-3 gap-2">
                                    <div className="rounded-2xl bg-cream/80 p-3 dark:bg-slate-950/60">
                                        <p className="text-xs opacity-65">Điện</p>
                                        <p className="mt-1 text-sm font-bold tabular-nums">
                                            {Number(b.electricPrice).toLocaleString("vi-VN")} đ
                                        </p>
                                    </div>
                                    <div className="rounded-2xl bg-cream/80 p-3 dark:bg-slate-950/60">
                                        <p className="text-xs opacity-65">Nước</p>
                                        <p className="mt-1 text-sm font-bold tabular-nums">
                                            {Number(b.waterPrice).toLocaleString("vi-VN")} đ
                                        </p>
                                    </div>
                                    <div className="rounded-2xl bg-cream/80 p-3 dark:bg-slate-950/60">
                                        <p className="text-xs opacity-65">Dịch vụ</p>
                                        <p className="mt-1 text-sm font-bold tabular-nums">
                                            {Number(b.serviceFee).toLocaleString("vi-VN")} đ
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-5 flex flex-wrap gap-2">
                                <Button variant="secondary" onClick={() => setEditing(b)}>Sửa</Button>
                                <Button variant="danger" onClick={() => handleDelete(b)}>Xóa</Button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            {editing !== undefined && (
                <BuildingFormModal
                    key={editing?._id ?? "new"}
                    building={editing}
                    onClose={() => setEditing(undefined)}
                    onSubmit={handleSave}
                />
            )}
        </div>
    );
};

export default Buildings;
