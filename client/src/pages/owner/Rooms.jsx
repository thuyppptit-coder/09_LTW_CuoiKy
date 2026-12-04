import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import { useDebounce } from "../../hooks/useDebounce";
import Button from "../../components/Button";
import Badge from "../../components/Badge";
import Modal from "../../components/Modal";
import Pagination from "../../components/Pagination";
import InputField from "../../components/InputField";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import { RoomIcon } from "../../components/Icons";
import { formatMoney } from "../../utils/format";
import ImageUploader from "../../components/ImageUploader";
import { imageUrl } from "../../utils/imageUrl";
import heroImage from "../../assets/hero.jpg";
import { createImageFormData } from "../../utils/imageFormData";

const STATUS = {
    available: ["Trống", "green"],
    occupied: ["Đang thuê", "yellow"],
    maintenance: ["Đang sửa", "red"],
};
const emptyForm = { buildingId: "", name: "", price: "", deposit: "", area: "", description: "", status: "available" };
const selectClass =
    "min-h-10 w-full rounded-xl border border-black/10 bg-white/70 px-4 py-2.5 text-sm text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-ink/20 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:ring-white/20";

const Rooms = ({ buildingId: selectedBuildingId = "" }) => {
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebounce(search, 350);
    const [form, setForm] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [formError, setFormError] = useState("");
    const [imageError, setImageError] = useState("");
    const [actionError, setActionError] = useState("");

    const path = useMemo(() => {
        const q = new URLSearchParams({ page, limit: 8 });
        if (status) q.set("status", status);
        if (selectedBuildingId) q.set("buildingId", selectedBuildingId);
        if (debouncedSearch.trim()) q.set("q", debouncedSearch.trim());
        return `/rooms?${q}`;
    }, [page, status, selectedBuildingId, debouncedSearch]);

    const { data, loading, error, refetch } = useFetch(path);
    const { data: buildingData } = useFetch("/buildings");
    const rooms = data?.data ?? [];
    const buildings = buildingData?.data ?? [];

    const openCreate = () => {
        setEditingId(null);
        setForm({
            ...emptyForm,
            buildingId: selectedBuildingId || buildings[0]?._id || "",
            images: [],
            newImages: [],
        });
        setFormError("");
        setImageError("");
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
    };
    const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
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
            setFormError("Nhập đủ dãy trọ, tên phòng, giá, tiền cọc và diện tích (từ 1 m²)");
            return;
        }
        if (imageError) return;
        const values = { name: form.name, price, deposit, area, description: form.description };
        const body = createImageFormData(values, form.newImages);
        try {
            if (editingId) {
                if (form.status !== "occupied") body.append("status", form.status);
                await api(`/rooms/${editingId}`, { method: "PUT", body, isFormData: true });
            } else {
                body.append("buildingId", form.buildingId);
                await api("/rooms", { method: "POST", body, isFormData: true });
            }
            setForm(null);
            refetch();
        } catch (err) {
            setFormError(err.message);
        }
    };

    const handleDelete = async (room) => {
        if (!room.canDelete) return;
        if (!window.confirm(`Xóa phòng ${room.name}?`)) return;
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
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-cream-card px-5 py-4 dark:bg-slate-900">
                <div className="flex flex-wrap items-center gap-3">
                    <label htmlFor="roomSearch" className="text-sm font-medium opacity-75">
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
                        placeholder="Nhập tên phòng"
                        className={selectClass}
                    />
                    <label htmlFor="statusFilter" className="text-sm font-medium opacity-75">
                        Trạng thái:
                    </label>
                    <select
                        id="statusFilter"
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value);
                            setPage(1);
                        }}
                        className="min-h-10 rounded-xl border border-black/10 bg-white/70 px-4 py-2 text-sm text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-ink/20 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:ring-white/20"
                    >
                        <option value="">Tất cả</option>
                        {Object.entries(STATUS).map(([value, [label]]) => (
                            <option key={value} value={value}>{label}</option>
                        ))}
                    </select>
                </div>
                <Button onClick={openCreate}>Thêm phòng</Button>
            </div>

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
                    title="Chưa có phòng nào."
                />
            ) : (
                <ul className="space-y-3">
                    {rooms.map((r) => (
                        <li
                            key={r._id}
                            className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-cream-card p-5 dark:bg-slate-900"
                        >
                            <div className="flex items-center gap-3.5">
                                <img
                                    src={r.images?.[0] ? imageUrl(r.images[0]) : heroImage}
                                    alt={`Phòng ${r.name}`}
                                    onError={(event) => {
                                        event.currentTarget.onerror = null;
                                        event.currentTarget.src = heroImage;
                                    }}
                                    className="h-14 w-16 shrink-0 rounded-xl object-cover"
                                />
                                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream text-ink dark:bg-slate-800 dark:text-slate-200">
                                    <RoomIcon className="h-5 w-5" />
                                </span>
                                <div>
                                    <Link
                                        to={`/owner/rooms/${r._id}`}
                                        className="text-lg font-bold tracking-tight transition-colors hover:underline"
                                    >
                                        Phòng {r.name}
                                    </Link>
                                    <p className="text-sm opacity-75 tabular-nums">
                                        {r.buildingId?.name} · {r.area} m² · {formatMoney(r.price)}/tháng · Cọc: {formatMoney(r.deposit ?? 0)}
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge color={STATUS[r.status][1]}>{STATUS[r.status][0]}</Badge>
                                <Button variant="secondary" onClick={() => openEdit(r)}>Sửa</Button>
                                <details className="relative">
                                    <summary className="min-h-10 cursor-pointer list-none rounded-xl border border-black/10 px-4 py-2 text-sm font-medium dark:border-white/10">
                                        Thao tác khác
                                    </summary>
                                    <div className="absolute right-0 z-10 mt-2 w-56 rounded-2xl border border-black/10 bg-white p-3 shadow-lg dark:border-white/10 dark:bg-slate-900">
                                        <Button
                                            variant="danger"
                                            onClick={() => handleDelete(r)}
                                            disabled={!r.canDelete}
                                            title={r.deleteBlockReason || ""}
                                        >
                                            Xóa phòng
                                        </Button>
                                        {!r.canDelete && (
                                            <p className="mt-2 text-xs text-rose-700 dark:text-rose-300">{r.deleteBlockReason}</p>
                                        )}
                                    </div>
                                </details>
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
                                    className={selectClass}
                                >
                                    {buildings.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
                                </select>
                            </div>
                        )}
                        {selectedBuildingId && (
                            <p className="mb-4 text-sm opacity-75">Dãy trọ đã chọn sẵn.</p>
                        )}
                        <InputField label="Tên phòng" name="name" value={form.name} onChange={handleChange} />
                        <InputField label="Giá thuê (đ/tháng)" name="price" type="number" min="0" value={form.price} onChange={handleChange} />
                        <InputField label="Tiền cọc (đ)" name="deposit" type="number" min="0" value={form.deposit} onChange={handleChange} />
                        <InputField label="Diện tích (m²)" name="area" type="number" min="1" value={form.area} onChange={handleChange} />
                        <InputField label="Mô tả" name="description" value={form.description} onChange={handleChange} />
                        <ImageUploader
                            existingImages={form.images}
                            files={form.newImages}
                            onChange={(newImages) => setForm((prev) => ({ ...prev, newImages }))}
                            onError={setImageError}
                            label="Ảnh phòng (tối đa 3 ảnh, 2MB/ảnh)"
                        />
                        {imageError && <p className="mb-4 text-sm text-rose-600 dark:text-rose-400">{imageError}</p>}
                        {editingId && form.status !== "occupied" && (
                            <div className="mb-4">
                                <label htmlFor="roomStatus" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                                    Trạng thái
                                </label>
                                <select
                                    id="roomStatus"
                                    name="status"
                                    value={form.status}
                                    onChange={handleChange}
                                    className={selectClass}
                                >
                                    <option value="available">Trống</option>
                                    <option value="maintenance">Đang sửa</option>
                                </select>
                            </div>
                        )}
                        {formError && (
                            <p className="mb-4 rounded-2xl bg-rose-200/70 px-4 py-2.5 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                                {formError}
                            </p>
                        )}
                        <div className="mt-5 flex justify-end gap-2">
                            <Button variant="secondary" onClick={() => setForm(null)}>Hủy</Button>
                            <Button type="submit">Lưu</Button>
                        </div>
                    </form>
                )}
            </Modal>
        </div>
    );
};

export default Rooms;
