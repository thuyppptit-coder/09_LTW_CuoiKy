import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import Badge from "../../components/Badge";
import Button from "../../components/Button";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import BuildingFormModal from "../../components/BuildingFormModal";
import ImageGallery from "../../components/ImageGallery";
import Rooms from "./Rooms";
import { BuildingIcon, ChevronLeftIcon, ChevronRightIcon } from "../../components/Icons";
import { formatMoney } from "../../utils/format";
import { createImageFormData } from "../../utils/imageFormData";
import useConfirm from "../../hooks/useConfirm";
import { imageUrl } from "../../utils/imageUrl";

const ICON_TONES = [
    "bg-pastel-pink text-ink dark:bg-pink-300/70",
    "bg-pastel-blue text-ink dark:bg-blue-300/60",
    "bg-pastel-yellow text-ink dark:bg-yellow-300/70",
];

const BuildingCover = ({ src, alt }) => {
    const [failed, setFailed] = useState(false);
    if (!src || failed) return null;

    return (
        <img
            src={imageUrl(src)}
            alt={alt}
            onError={() => setFailed(true)}
            className="mb-4 h-40 w-full rounded-2xl object-cover"
        />
    );
};

const RoomStatsStrip = ({ stats }) => (
    <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-medium tabular-nums">
        <span className="rounded-md bg-emerald-100/90 px-2.5 py-1 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200">
            Trống: {stats?.available ?? 0}
        </span>
        <span className="rounded-md bg-amber-100/90 px-2.5 py-1 text-amber-950 dark:bg-amber-400/20 dark:text-amber-200">
            Đang thuê: {stats?.occupied ?? 0}
        </span>
        <span className="rounded-md bg-rose-100/90 px-2.5 py-1 text-rose-900 dark:bg-rose-500/20 dark:text-rose-200">
            Đang sửa: {stats?.maintenance ?? 0}
        </span>
    </div>
);

const Buildings = () => {
    const { buildingId } = useParams();
    const navigate = useNavigate();
    const { data, loading, error, refetch } = useFetch("/buildings");
    const [editing, setEditing] = useState(undefined);
    const [actionError, setActionError] = useState(null);
    const { confirm, confirmDialog } = useConfirm();
    const buildings = data?.data ?? [];
    const building = buildings.find((item) => item._id === buildingId);

    const handleSave = async (values, images, keptImages = []) => {
        const body = createImageFormData(values, images);
        if (editing?._id) {
            body.append("keepImages", JSON.stringify(keptImages));
            await api(`/buildings/${editing._id}`, { method: "PUT", body, isFormData: true });
        } else {
            await api("/buildings", { method: "POST", body, isFormData: true });
        }
        setEditing(undefined);
        refetch();
    };

    const handleDelete = async (item) => {
        if (!item.canDelete) {
            setActionError({
                text: `Không thể xóa "${item.name}" vì đang có ${item.roomCount} phòng. Hãy xóa hoặc chuyển hết phòng trước khi xóa dãy.`,
                buildingId: item._id,
                buildingName: item.name,
            });
            return;
        }
        if (!(await confirm({ title: "Xóa dãy trọ", message: `Xóa dãy trọ "${item.name}"?` }))) return;
        setActionError(null);
        try {
            await api(`/buildings/${item._id}`, { method: "DELETE" });
            refetch();
        } catch (err) {
            setActionError({ text: err.message });
        }
    };

    if (buildingId) {
        if (loading) return <Spinner />;
        if (error || !building) {
            return (
                <div className="space-y-4">
                    <Button variant="secondary" onClick={() => navigate("/owner/buildings")}>
                        <ChevronLeftIcon className="h-4 w-4" />
                        <span>Quay lại dãy trọ</span>
                    </Button>
                    <EmptyState icon={<BuildingIcon className="h-6 w-6" />} title={error || "Không tìm thấy dãy trọ."} />
                </div>
            );
        }
        const hasImages = (building.images ?? []).filter(Boolean).length > 0;
        return (
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <Button variant="secondary" onClick={() => navigate("/owner/buildings")}>
                        <ChevronLeftIcon className="h-4 w-4" />
                        <span>Quay lại dãy trọ</span>
                    </Button>
                    <Button variant="secondary" onClick={() => setEditing(building)}>
                        Sửa thông tin dãy
                    </Button>
                </div>

                <section className={`grid gap-5 rounded-xl bg-cream-card p-5 dark:bg-slate-900 sm:p-6 ${hasImages ? "sm:grid-cols-2" : ""}`}>
                    {hasImages && <ImageGallery images={building.images} alt={`Ảnh ${building.name}`} />}
                    <div className="flex flex-col justify-center">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h1 className="text-2xl font-bold tracking-tight">{building.name}</h1>
                            <Badge color="green">{building.roomCount ?? 0} phòng</Badge>
                        </div>
                        <p className="mt-1.5 text-sm opacity-75">{building.address}</p>
                        <RoomStatsStrip stats={building.roomStats} />
                        <div className="mt-5 grid grid-cols-3 gap-2.5">
                            <div className="rounded-lg bg-cream/80 p-3 dark:bg-slate-950/60">
                                <p className="text-xs opacity-65">Điện</p>
                                <p className="mt-1 text-sm font-bold tabular-nums">{formatMoney(building.electricPrice)}/số</p>
                            </div>
                            <div className="rounded-lg bg-cream/80 p-3 dark:bg-slate-950/60">
                                <p className="text-xs opacity-65">Nước</p>
                                <p className="mt-1 text-sm font-bold tabular-nums">{formatMoney(building.waterPrice)}/số</p>
                            </div>
                            <div className="rounded-lg bg-cream/80 p-3 dark:bg-slate-950/60">
                                <p className="text-xs opacity-65">Dịch vụ</p>
                                <p className="mt-1 text-sm font-bold tabular-nums">{formatMoney(building.serviceFee)}/tháng</p>
                            </div>
                        </div>
                        {building.description && <p className="mt-4 text-sm leading-relaxed opacity-80">{building.description}</p>}
                    </div>
                </section>

                <Rooms buildingId={building._id} />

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
    }

    const totalRooms = buildings.reduce((sum, item) => sum + (item.roomCount || 0), 0);
    const totalAvailable = buildings.reduce((sum, item) => sum + (item.roomStats?.available || 0), 0);

    return (
        <div className="space-y-5">
            {confirmDialog}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-cream-card px-5 py-4 dark:bg-slate-900">
                <div>
                    <p className="text-sm font-semibold tabular-nums">
                        Tổng cộng {buildings.length} dãy trọ · {totalRooms} phòng
                    </p>
                    <p className="text-xs opacity-70 tabular-nums">
                        Đang còn {totalAvailable} phòng trống sẵn sàng cho thuê
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        to="/owner/rooms"
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-black/10 bg-white/70 px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-white dark:border-white/10 dark:bg-slate-800 dark:text-slate-100"
                    >
                        <span>Xem tất cả phòng</span>
                    </Link>
                    <Button onClick={() => setEditing(null)}>Thêm dãy trọ</Button>
                </div>
            </div>

            {(error || actionError) && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                    <p>{error || actionError.text}</p>
                    {actionError?.buildingId && (
                        <Link
                            to={`/owner/buildings/${actionError.buildingId}`}
                            className="font-semibold underline underline-offset-2"
                        >
                            Mở phòng của {actionError.buildingName} →
                        </Link>
                    )}
                </div>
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
                        <li key={item._id} className="flex flex-col justify-between rounded-xl bg-cream-card p-6 dark:bg-slate-900">
                            <div>
                                <BuildingCover src={item.images?.[0]} alt={item.name} />
                                <div className="flex items-start justify-between gap-3">
                                    <Link to={`/owner/buildings/${item._id}`} className="group flex min-w-0 items-start gap-3.5">
                                        <span className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${ICON_TONES[index % ICON_TONES.length]}`}>
                                            <BuildingIcon className="h-5 w-5" />
                                        </span>
                                        <div className="min-w-0">
                                            <h2 className="text-xl font-bold tracking-tight group-hover:underline">{item.name}</h2>
                                            <p className="mt-0.5 text-sm opacity-70">{item.address}</p>
                                        </div>
                                    </Link>
                                    <Badge color={item.roomCount > 0 ? "green" : "gray"}>
                                        {item.roomCount ?? 0} phòng
                                    </Badge>
                                </div>

                                <RoomStatsStrip stats={item.roomStats} />

                                <div className="mt-4 grid grid-cols-3 gap-2">
                                    <div className="rounded-lg bg-cream/80 p-3 dark:bg-slate-950/60">
                                        <p className="text-xs opacity-65">Điện</p>
                                        <p className="mt-1 text-sm font-bold tabular-nums">{formatMoney(item.electricPrice)}</p>
                                    </div>
                                    <div className="rounded-lg bg-cream/80 p-3 dark:bg-slate-950/60">
                                        <p className="text-xs opacity-65">Nước</p>
                                        <p className="mt-1 text-sm font-bold tabular-nums">{formatMoney(item.waterPrice)}</p>
                                    </div>
                                    <div className="rounded-lg bg-cream/80 p-3 dark:bg-slate-950/60">
                                        <p className="text-xs opacity-65">Dịch vụ</p>
                                        <p className="mt-1 text-sm font-bold tabular-nums">{formatMoney(item.serviceFee)}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                                <Link
                                    to={`/owner/buildings/${item._id}`}
                                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-85 dark:bg-cream dark:text-ink"
                                >
                                    <span>Quản lý phòng</span>
                                    <ChevronRightIcon className="h-4 w-4" />
                                </Link>
                                <div className="flex flex-wrap gap-2">
                                    <Button variant="secondary" onClick={() => setEditing(item)}>Sửa</Button>
                                    <Button variant="danger" onClick={() => handleDelete(item)}>Xóa</Button>
                                </div>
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