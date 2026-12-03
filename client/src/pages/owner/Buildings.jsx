import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import Button from "../../components/Button";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import BuildingFormModal from "../../components/BuildingFormModal";
import ImageGallery from "../../components/ImageGallery";
import Rooms from "./Rooms";
import { BuildingIcon } from "../../components/Icons";
import { formatMoney } from "../../utils/format";
import { createImageFormData } from "../../utils/imageFormData";
import { imageUrl } from "../../utils/imageUrl";
import heroImage from "../../assets/hero.png";

const ICON_TONES = [
    "bg-pastel-pink text-ink dark:bg-pink-300/70",
    "bg-pastel-blue text-ink dark:bg-blue-300/60",
    "bg-pastel-yellow text-ink dark:bg-yellow-300/70",
];

const Buildings = () => {
    const { buildingId } = useParams();
    const navigate = useNavigate();
    const { data, loading, error, refetch } = useFetch("/buildings");
    const [editing, setEditing] = useState(undefined);
    const [actionError, setActionError] = useState("");
    const buildings = data?.data ?? [];
    const building = buildings.find((item) => item._id === buildingId);

    const handleSave = async (values, images) => {
        const body = createImageFormData(values, images);
        if (editing?._id) {
            await api(`/buildings/${editing._id}`, { method: "PUT", body, isFormData: true });
        } else {
            await api("/buildings", { method: "POST", body, isFormData: true });
        }
        setEditing(undefined);
        refetch();
    };

    const handleDelete = async (item) => {
        if (!item.canDelete) return;
        if (!window.confirm(`Xóa dãy trọ "${item.name}"?`)) return;
        setActionError("");
        try {
            await api(`/buildings/${item._id}`, { method: "DELETE" });
            refetch();
        } catch (err) {
            setActionError(err.message);
        }
    };

    if (buildingId) {
        if (loading) return <Spinner />;
        if (error || !building) {
            return (
                <div className="space-y-4">
                    <Button variant="secondary" onClick={() => navigate("/owner/buildings")}>Quay lại dãy trọ</Button>
                    <EmptyState icon={<BuildingIcon className="h-6 w-6" />} title={error || "Không tìm thấy dãy trọ."} />
                </div>
            );
        }
        return (
            <div className="space-y-6">
                <Button variant="secondary" onClick={() => navigate("/owner/buildings")}>Quay lại dãy trọ</Button>
                <section className="grid gap-5 rounded-3xl bg-cream-card p-5 dark:bg-slate-900 sm:grid-cols-2 sm:p-6">
                    <ImageGallery images={building.images} alt={`Ảnh ${building.name}`} />
                    <div className="flex flex-col justify-center">
                        <h1 className="text-2xl font-bold tracking-tight">{building.name}</h1>
                        <p className="mt-2 text-sm opacity-75">{building.address}</p>
                        <div className="mt-5 grid grid-cols-3 gap-2 text-sm">
                            <p>Điện: {formatMoney(building.electricPrice)}</p>
                            <p>Nước: {formatMoney(building.waterPrice)}</p>
                            <p>Dịch vụ: {formatMoney(building.serviceFee)}</p>
                        </div>
                        {building.description && <p className="mt-4 text-sm leading-relaxed">{building.description}</p>}
                    </div>
                </section>
                <Rooms buildingId={building._id} />
            </div>
        );
    }

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-cream-card px-5 py-4 dark:bg-slate-900">
                <p className="text-sm font-medium opacity-75 tabular-nums">Tổng cộng {buildings.length} dãy trọ</p>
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
                    {buildings.map((item, index) => (
                        <li key={item._id} className="flex flex-col justify-between rounded-3xl bg-cream-card p-6 dark:bg-slate-900">
                            <div>
                                <Link to={`/owner/buildings/${item._id}`} className="group block">
                                    <img
                                        src={item.images?.[0] ? imageUrl(item.images[0]) : heroImage}
                                        alt={item.name}
                                        onError={(event) => {
                                            event.currentTarget.onerror = null;
                                            event.currentTarget.src = heroImage;
                                        }}
                                        className="mb-4 h-40 w-full rounded-2xl object-cover"
                                    />
                                    <div className="flex items-start gap-3.5">
                                        <span className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${ICON_TONES[index % ICON_TONES.length]}`}>
                                            <BuildingIcon className="h-5 w-5" />
                                        </span>
                                        <div className="min-w-0">
                                            <h2 className="text-xl font-bold tracking-tight group-hover:underline">{item.name}</h2>
                                            <p className="mt-0.5 text-sm opacity-70">{item.address}</p>
                                            <p className="mt-1 text-xs opacity-70">{item.roomCount ?? 0} phòng · Mở danh sách phòng</p>
                                        </div>
                                    </div>
                                </Link>

                                <div className="mt-5 grid grid-cols-3 gap-2">
                                    <div className="rounded-2xl bg-cream/80 p-3 dark:bg-slate-950/60">
                                        <p className="text-xs opacity-65">Điện</p>
                                        <p className="mt-1 text-sm font-bold tabular-nums">{formatMoney(item.electricPrice)}</p>
                                    </div>
                                    <div className="rounded-2xl bg-cream/80 p-3 dark:bg-slate-950/60">
                                        <p className="text-xs opacity-65">Nước</p>
                                        <p className="mt-1 text-sm font-bold tabular-nums">{formatMoney(item.waterPrice)}</p>
                                    </div>
                                    <div className="rounded-2xl bg-cream/80 p-3 dark:bg-slate-950/60">
                                        <p className="text-xs opacity-65">Dịch vụ</p>
                                        <p className="mt-1 text-sm font-bold tabular-nums">{formatMoney(item.serviceFee)}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-5 flex flex-wrap gap-2">
                                <Button variant="secondary" onClick={() => setEditing(item)}>Sửa</Button>
                                <Button
                                    variant="danger"
                                    onClick={() => handleDelete(item)}
                                    disabled={!item.canDelete}
                                    title={item.deleteBlockReason || ""}
                                >
                                    Xóa
                                </Button>
                                {!item.canDelete && <p className="w-full text-xs text-rose-700 dark:text-rose-300">{item.deleteBlockReason}</p>}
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
