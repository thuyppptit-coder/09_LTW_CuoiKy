import { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import { useDebounce } from "../../hooks/useDebounce";
import Button from "../../components/Button";
import Badge from "../../components/Badge";
import Modal from "../../components/Modal";
import Pagination from "../../components/Pagination";
import InputField from "../../components/InputField";
import ImageUploader from "../../components/ImageUploader";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import { RoomIcon } from "../../components/Icons";
import useConfirm from "../../hooks/useConfirm";
import { formatDate, formatMoney } from "../../utils/format";
import { imageUrl } from "../../utils/imageUrl";
import { createImageFormData } from "../../utils/imageFormData";

const STATUS = {
    available: ["Trống", "green"],
    occupied: ["Đang thuê", "yellow"],
    maintenance: ["Đang sửa", "red"],
};
const STATUS_FILTERS = [
    ["", "Tất cả"],
    ["available", "Trống"],
    ["occupied", "Đang thuê"],
    ["maintenance", "Đang sửa"],
];
const emptyForm = { buildingId: "", name: "", price: "", deposit: "", area: "", description: "", status: "available" };
const inputClass =
    "min-h-10 rounded-lg border border-black/10 bg-white/80 px-3.5 py-2 text-sm text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-brand/25 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:ring-white/20";

const RoomThumb = ({ src, alt }) => {
    const [failed, setFailed] = useState(false);

    if (!src || failed) {
        return (
            <span className="inline-flex h-12 w-14 shrink-0 items-center justify-center rounded-lg bg-cream text-ink dark:bg-slate-800 dark:text-slate-200">
                <RoomIcon className="h-5 w-5" />
            </span>
        );
    }

    return (
        <img
            src={imageUrl(src)}
            alt={alt}
            onError={() => setFailed(true)}
            className="h-12 w-14 shrink-0 rounded-lg object-cover"
        />
    );
};

const Rooms = ({ buildingId: selectedBuildingId = "" }) => {
    const navigate = useNavigate();
    const [buildingFilter, setBuildingFilter] = useState("");
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebounce(search, 350);
    const [form, setForm] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [formError, setFormError] = useState("");
    const [imageError, setImageError] = useState("");
    const [saving, setSaving] = useState(false);
    const [actionError, setActionError] = useState("");
    const { confirm, confirmDialog } = useConfirm();

    const activeBuildingId = selectedBuildingId || buildingFilter;

    const path = useMemo(() => {
        const q = new URLSearchParams({ page, limit: 8 });
        if (status) q.set("status", status);
        if (activeBuildingId) q.set("buildingId", activeBuildingId);
        if (debouncedSearch.trim()) q.set("q", debouncedSearch.trim());
        return `/rooms?${q}`;
    }, [page, status, activeBuildingId, debouncedSearch]);

    const { data, loading, error, refetch } = useFetch(path);
    const { data: buildingData } = useFetch("/buildings");
    const rooms = data?.data ?? [];
    const buildings = buildingData?.data ?? [];
    const totalRooms = data?.pagination?.total ?? rooms.length;

    const openCreate = () => {
        setEditingId(null);
        setForm({
            ...emptyForm,
            buildingId: activeBuildingId || buildings[0]?._id || "",
            images: [],
            newImages: [],
        });
        setFormError("");
        setImageError("");
        setSaving(false);
    };

    const openEdit = (r) => {
        setEditingId(r._id);
        setForm({
            buildingId: r.buildingId?._id ?? "",
            name: r.name,
            price: r.price,
            deposit: r.deposit ?? 0,
            area: r.area,
            description: r.description ?? "",
            status: r.status,
            images: r.images ?? [],
            newImages: [],
        });
        setFormError("");
        setImageError("");
        setSaving(false);
    };

    const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

    const handleRemoveExistingImage = (removeIndex) => {
        setImageError("");
        setForm((prev) => ({
            ...prev,
            images: prev.images.filter((_, index) => index !== removeIndex),
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (saving) return;
        const price = Number(form.price);
        const deposit = Number(form.deposit);
        const area = Number(form.area);
        if (
            !form.name.trim() ||
            !form.buildingId ||
            form.price === "" ||
            !Number.isFinite(price) ||
            price < 0 ||
            form.deposit === "" ||
            !Number.isFinite(deposit) ||
            deposit < 0 ||
            form.area === "" ||
            !Number.isFinite(area) ||
            area < 1
        ) {
            setFormError("Vui lòng nhập đủ dãy trọ, tên phòng, giá thuê, tiền cọc và diện tích (từ 1 m²).");
            return;
        }
        if (imageError) return;

        const values = {
            name: form.name.trim(),
            price,
            deposit,
            area,
            description: form.description.trim(),
        };
        const body = createImageFormData(values, form.newImages);
        setSaving(true);
        setFormError("");
        try {
            if (editingId) {
                body.append("keepImages", JSON.stringify(form.images));
                if (form.status !== "occupied") body.append("status", form.status);
                await api(`/rooms/${editingId}`, { method: "PUT", body, isFormData: true });
            } else {
                body.append("buildingId", form.buildingId);
                if (form.status === "maintenance") body.append("status", "maintenance");
                await api("/rooms", { method: "POST", body, isFormData: true });
            }
            setForm(null);
            refetch();
        } catch (err) {
            setFormError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (room) => {
        if (!room.canDelete) {
            setActionError(`Không thể xóa Phòng ${room.name}: ${room.deleteBlockReason.toLowerCase()}.`);
            return;
        }
        if (!(await confirm({ title: "Xóa phòng", message: `Xóa phòng ${room.name}?` }))) return;
        setActionError("");
        try {
            await api(`/rooms/${room._id}`, { method: "DELETE" });
            refetch();
        } catch (err) {
            setActionError(err.message);
        }
    };

    return (
        <div className="space-y-5">
            {confirmDialog}
            <div className="space-y-3 rounded-xl bg-cream-card p-5 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {STATUS_FILTERS.map(([value, label]) => (
                            <button
                                key={value || "all"}
                                type="button"
                                onClick={() => {
                                    setStatus(value);
                                    setPage(1);
                                }}
                                className={`min-h-9 cursor-pointer rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                                    status === value
                                        ? "bg-ink text-white dark:bg-cream dark:text-ink"
                                        : "bg-cream/80 text-ink/80 hover:bg-black/5 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    <Button onClick={openCreate} disabled={buildings.length === 0}>
                        Thêm phòng
                    </Button>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex min-w-[200px] flex-1 items-center gap-2">
                        <label htmlFor="roomSearch" className="shrink-0 text-sm font-medium opacity-75">
                            Tìm phòng:
                        </label>
                        <input
                            id="roomSearch"
                            type="search"
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setPage(1);
                            }}
                            placeholder="VD: A101, A201..."
                            className={`${inputClass} w-full`}
                        />
                    </div>

                    {!selectedBuildingId && (
                        <div className="flex items-center gap-2">
                            <label htmlFor="buildingFilter" className="shrink-0 text-sm font-medium opacity-75">
                                Dãy trọ:
                            </label>
                            <select
                                id="buildingFilter"
                                value={buildingFilter}
                                onChange={(e) => {
                                    setBuildingFilter(e.target.value);
                                    setPage(1);
                                }}
                                className={inputClass}
                            >
                                <option value="">Tất cả dãy</option>
                                {buildings.map((b) => (
                                    <option key={b._id} value={b._id}>{b.name}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    <span className="text-xs font-medium opacity-65 tabular-nums">
                        {loading ? "..." : `${totalRooms} phòng`}
                    </span>
                </div>
            </div>

            {!loading && buildings.length === 0 && (
                <p className="rounded-2xl bg-amber-100/80 px-4 py-3 text-sm text-amber-950 dark:bg-amber-300/15 dark:text-amber-200">
                    Chưa có dãy trọ nào. Hãy tạo dãy trọ ở mục <Link to="/owner/buildings" className="font-semibold underline">Dãy trọ</Link> trước khi thêm phòng.
                </p>
            )}

            {(error || actionError) && (
                <p className="rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                    {error || actionError}
                </p>
            )}

            {loading ? (
                <Spinner />
            ) : rooms.length === 0 ? (
                <EmptyState
                    icon={<RoomIcon className="h-6 w-6" />}
                    title="Không có phòng phù hợp."
                    description="Thử bỏ bộ lọc hoặc bấm Thêm phòng để tạo phòng mới."
                />
            ) : (
                <ul className="space-y-3">
                    {rooms.map((r) => (
                        <li
                            key={r._id}
                            className="flex flex-col gap-3 rounded-xl bg-cream-card p-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between dark:bg-slate-900"
                        >
                            <div className="flex min-w-0 flex-1 items-center gap-3.5">
                                <RoomThumb src={r.images?.[0]} alt={`Phòng ${r.name}`} />
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Link
                                            to={`/owner/rooms/${r._id}`}
                                            className="text-lg font-bold tracking-tight transition-colors hover:underline"
                                        >
                                            Phòng {r.name}
                                        </Link>
                                        <Badge color={STATUS[r.status]?.[1] || "gray"}>
                                            {STATUS[r.status]?.[0] || r.status}
                                        </Badge>
                                    </div>
                                    <p className="mt-0.5 text-sm opacity-75 tabular-nums">
                                        {r.buildingId?.name ? `${r.buildingId.name} · ` : ""}
                                        {r.area} m² · {formatMoney(r.price)}/tháng · Cọc: {formatMoney(r.deposit ?? 0)}
                                    </p>
                                    {r.activeContract && (
                                        <p className="mt-1 text-xs font-medium text-emerald-800 tabular-nums dark:text-emerald-300">
                                            Người thuê: {r.activeContract.tenantId?.name || "—"}
                                            {r.activeContract.tenantId?.phone ? ` (${r.activeContract.tenantId.phone})` : ""}
                                            {r.activeContract.endDate ? ` · Hết hạn ${formatDate(r.activeContract.endDate)}` : ""}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                                {r.status === "available" && (
                                    <Button
                                        size="sm"
                                        onClick={() => navigate("/owner/contracts", { state: { roomId: r._id } })}
                                    >
                                        Tạo hợp đồng
                                    </Button>
                                )}
                                <Link
                                    to={`/owner/rooms/${r._id}`}
                                    className="inline-flex min-h-9 items-center rounded-xl border border-black/10 bg-white/70 px-3.5 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-white dark:border-white/10 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                                >
                                    Chi tiết
                                </Link>
                                <Button variant="secondary" size="sm" onClick={() => openEdit(r)}>Sửa</Button>
                                <Button variant="danger" size="sm" onClick={() => handleDelete(r)}>Xóa</Button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            <Pagination page={page} totalPages={data?.pagination?.totalPages ?? 1} onPageChange={setPage} />

            <Modal open={!!form} title={editingId ? "Sửa phòng" : "Thêm phòng"} onClose={() => setForm(null)}>
                {form && (
                    <form onSubmit={handleSubmit} noValidate>
                        {!selectedBuildingId && !editingId && (
                            <div className="mb-4">
                                <label htmlFor="buildingId" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                                    Dãy trọ
                                </label>
                                <select
                                    id="buildingId"
                                    name="buildingId"
                                    value={form.buildingId}
                                    onChange={handleChange}
                                    className={`${inputClass} w-full`}
                                >
                                    {buildings.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
                                </select>
                            </div>
                        )}
                        <InputField label="Tên phòng" name="name" placeholder="VD: A101" value={form.name} onChange={handleChange} />
                        <div className="grid gap-3 sm:grid-cols-2">
                            <InputField label="Giá thuê (đ/tháng)" name="price" type="number" min="0" placeholder="VD: 2500000" value={form.price} onChange={handleChange} />
                            <InputField label="Tiền cọc (đ)" name="deposit" type="number" min="0" placeholder="VD: 2500000" value={form.deposit} onChange={handleChange} />
                        </div>
                        <InputField label="Diện tích (m²)" name="area" type="number" min="1" placeholder="VD: 22" value={form.area} onChange={handleChange} />
                        <InputField label="Mô tả (không bắt buộc)" name="description" placeholder="VD: Tầng 2, có gác lửng, ban công..." value={form.description} onChange={handleChange} />
                        <ImageUploader
                            existingImages={form.images}
                            files={form.newImages}
                            onChange={(newImages) => setForm((prev) => ({ ...prev, newImages }))}
                            onRemoveExisting={editingId ? handleRemoveExistingImage : undefined}
                            onError={setImageError}
                            label="Ảnh phòng (tối đa 3 ảnh, 2MB/ảnh)"
                        />
                        {imageError && <p className="mb-4 text-sm text-rose-600 dark:text-rose-400">{imageError}</p>}

                        {(!editingId || form.status !== "occupied") ? (
                            <div className="mb-4">
                                <label htmlFor="roomStatus" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                                    Trạng thái
                                </label>
                                <select
                                    id="roomStatus"
                                    name="status"
                                    value={form.status}
                                    onChange={handleChange}
                                    className={`${inputClass} w-full`}
                                >
                                    <option value="available">Trống</option>
                                    <option value="maintenance">Đang sửa</option>
                                </select>
                            </div>
                        ) : (
                            <p className="mb-4 rounded-2xl bg-amber-100/80 px-4 py-2.5 text-xs text-amber-950 dark:bg-amber-300/15 dark:text-amber-200">
                                Phòng đang có hợp đồng hiệu lực. Nếu muốn chuyển về Trống hoặc Đang sửa, hãy kết thúc hợp đồng ở mục Hợp đồng trước.
                            </p>
                        )}

                        {formError && (
                            <p className="mb-4 rounded-2xl bg-rose-200/70 px-4 py-2.5 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                                {formError}
                            </p>
                        )}
                        <div className="mt-5 flex justify-end gap-2">
                            <Button variant="secondary" onClick={() => setForm(null)} disabled={saving}>Hủy</Button>
                            <Button type="submit" disabled={saving}>{saving ? "Đang lưu..." : "Lưu"}</Button>
                        </div>
                    </form>
                )}
            </Modal>
        </div>
    );
};

export default Rooms;