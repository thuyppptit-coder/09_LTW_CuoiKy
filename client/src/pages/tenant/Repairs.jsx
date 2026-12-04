import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import InputField from "../../components/InputField";
import Button from "../../components/Button";
import Badge from "../../components/Badge";
import Modal from "../../components/Modal";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import { RepairIcon, ContractIcon, CloseIcon, HomeIcon } from "../../components/Icons";
import { STATUS_LABELS } from "../../utils/repairStatus";
import { imageUrl } from "../../utils/imageUrl";

const STATUS_COLORS = { new: "blue", in_progress: "yellow", done: "green" };
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 2 * 1024 * 1024;
const MAX_FILES = 3;

const validate = ({ title, roomId }, files, requireRoomSelect) => {
    const errors = {};
    if (requireRoomSelect && !roomId) errors.roomId = "Vui lòng chọn phòng cần sửa chữa";
    if (!title.trim()) errors.title = "Vui lòng nhập tiêu đề";
    if (files.length > MAX_FILES) errors.images = "Tối đa 3 ảnh";
    else if (files.some((f) => !ALLOWED_TYPES.includes(f.type))) errors.images = "Chỉ nhận ảnh JPG, PNG, WEBP";
    else if (files.some((f) => f.size > MAX_SIZE)) errors.images = "Mỗi ảnh tối đa 2MB";
    return errors;
};

const RepairThumbnail = ({ src }) => {
    const [failed, setFailed] = useState(false);
    const resolvedSrc = imageUrl(src);

    if (failed || !resolvedSrc) {
        return (
            <div className="flex h-20 w-20 items-center justify-center rounded-xl border border-dashed border-black/15 bg-cream-card px-2 text-center text-[11px] opacity-65 dark:border-white/15 dark:bg-slate-800">
                Lỗi tải ảnh
            </div>
        );
    }

    return (
        <a
            href={resolvedSrc}
            target="_blank"
            rel="noreferrer"
            className="overflow-hidden rounded-xl border border-black/10 transition-opacity hover:opacity-85 dark:border-white/10"
        >
            <img
                src={resolvedSrc}
                alt="Ảnh sự cố"
                loading="lazy"
                onError={() => setFailed(true)}
                className="h-20 w-20 object-cover"
            />
        </a>
    );
};

const Repairs = () => {
    const { data: overviewData, loading: overviewLoading } = useFetch("/tenant/overview");
    const { data, loading, refetch } = useFetch("/repairs/mine");

    const activeContracts = useMemo(() => {
        if (overviewData?.contracts) return overviewData.contracts;
        return overviewData?.contract ? [overviewData.contract] : [];
    }, [overviewData]);

    const activeRooms = useMemo(
        () => activeContracts.map((c) => c.roomId).filter(Boolean),
        [activeContracts]
    );
    const hasActiveContract = activeContracts.length > 0;
    const hasMultipleRooms = activeRooms.length > 1;

    const repairs = data?.repairs ?? [];
    const [form, setForm] = useState({ roomId: "", title: "", description: "" });
    const [files, setFiles] = useState([]);
    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [cancelling, setCancelling] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");
    const fileInputRef = useRef(null);

    const selectedRoomId = useMemo(() => {
        if (form.roomId && activeRooms.some((r) => r._id === form.roomId)) {
            return form.roomId;
        }
        return activeRooms[0]?._id ?? "";
    }, [form.roomId, activeRooms]);

    const previews = useMemo(
        () => files.map((file) => ({ file, url: URL.createObjectURL(file) })),
        [files]
    );

    useEffect(() => {
        return () => {
            previews.forEach((item) => URL.revokeObjectURL(item.url));
        };
    }, [previews]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        setErrors((prev) => ({ ...prev, [name]: undefined }));
    };

    const handleSelectFiles = (e) => {
        const picked = Array.from(e.target.files || []);
        e.target.value = "";
        if (picked.length === 0) return;

        if (picked.some((f) => !ALLOWED_TYPES.includes(f.type))) {
            setErrors((prev) => ({ ...prev, images: "Chỉ nhận ảnh JPG, PNG, WEBP" }));
            return;
        }
        if (picked.some((f) => f.size > MAX_SIZE)) {
            setErrors((prev) => ({ ...prev, images: "Mỗi ảnh tối đa 2MB" }));
            return;
        }

        const combined = [...files, ...picked];
        if (combined.length > MAX_FILES) {
            setErrors((prev) => ({ ...prev, images: `Chỉ được chọn tối đa ${MAX_FILES} ảnh` }));
            setFiles(combined.slice(0, MAX_FILES));
        } else {
            setErrors((prev) => ({ ...prev, images: undefined }));
            setFiles(combined);
        }
    };

    const handleRemoveFile = (index) => {
        setFiles((prev) => prev.filter((_, idx) => idx !== index));
        setErrors((prev) => ({ ...prev, images: undefined }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!hasActiveContract) return;

        const payloadForm = { ...form, roomId: selectedRoomId };
        const found = validate(payloadForm, files, hasMultipleRooms);
        setErrors(found);
        if (Object.keys(found).length > 0) return;

        const body = new FormData();
        if (selectedRoomId) body.append("roomId", selectedRoomId);
        body.append("title", form.title.trim());
        body.append("description", form.description.trim());
        files.forEach((file) => body.append("images", file));

        setSubmitting(true);
        setServerError("");
        try {
            await api("/repairs", { method: "POST", body, isFormData: true });
            setForm((prev) => ({ roomId: prev.roomId, title: "", description: "" }));
            setFiles([]);
            if (fileInputRef.current) fileInputRef.current.value = "";
            refetch();
        } catch (err) {
            setServerError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleCancelConfirm = async () => {
        if (!cancelling) return;
        setDeleting(true);
        setDeleteError("");
        try {
            await api(`/repairs/${cancelling._id}`, { method: "DELETE" });
            setCancelling(null);
            refetch();
        } catch (err) {
            setDeleteError(err.message);
            setCancelling(null);
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="grid gap-6 lg:grid-cols-5 lg:items-start">
            <section className="rounded-3xl border border-black/10 bg-white p-6 shadow-xs lg:col-span-2 dark:border-white/10 dark:bg-slate-900">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-xl font-bold tracking-tight">Gửi yêu cầu sửa chữa</h2>
                    {hasActiveContract && activeRooms.length === 1 && (
                        <Badge color="green">Phòng {activeRooms[0].name}</Badge>
                    )}
                </div>

                {overviewLoading ? (
                    <Spinner />
                ) : !hasActiveContract ? (
                    <div className="rounded-2xl border border-amber-500/25 bg-amber-50/80 p-5 text-sm dark:border-amber-400/25 dark:bg-amber-400/10">
                        <div className="flex items-start gap-3">
                            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-300/30 dark:text-amber-200">
                                <ContractIcon className="h-5 w-5" />
                            </span>
                            <div>
                                <p className="font-semibold">Bạn chưa có hợp đồng thuê phòng</p>
                                <p className="mt-1 opacity-80">
                                    Chức năng gửi yêu cầu sửa chữa chỉ mở khi tài khoản của bạn có hợp đồng thuê đang hiệu lực.
                                </p>
                                <Link
                                    to="/"
                                    className="mt-4 inline-flex min-h-9 items-center gap-2 rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink"
                                >
                                    <HomeIcon className="h-4 w-4" />
                                    <span>Xem phòng đang trống</span>
                                </Link>
                            </div>
                        </div>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} noValidate>
                        {hasMultipleRooms && (
                            <div className="mb-4">
                                <label
                                    htmlFor="repair-room"
                                    className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200"
                                >
                                    Chọn phòng cần sửa chữa
                                </label>
                                <select
                                    id="repair-room"
                                    name="roomId"
                                    value={selectedRoomId}
                                    onChange={handleChange}
                                    className="min-h-10 w-full rounded-xl border border-black/10 bg-white/70 px-4 py-2.5 text-sm text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-ink/20 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:ring-white/20"
                                >
                                    {activeRooms.map((room) => (
                                        <option key={room._id} value={room._id}>
                                            Phòng {room.name}
                                            {room.buildingId?.name ? ` · ${room.buildingId.name}` : ""}
                                        </option>
                                    ))}
                                </select>
                                {errors.roomId && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.roomId}</p>
                                )}
                            </div>
                        )}

                        <InputField
                            label="Tiêu đề"
                            name="title"
                            placeholder="Ví dụ: Bóng đèn nhà tắm bị hỏng"
                            value={form.title}
                            onChange={handleChange}
                            error={errors.title}
                        />

                        <div className="mb-4">
                            <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                                Mô tả chi tiết
                            </label>
                            <textarea
                                id="description"
                                name="description"
                                rows="3"
                                placeholder="Mô tả tình trạng hư hỏng để chủ trọ chuẩn bị sửa chữa..."
                                value={form.description}
                                onChange={handleChange}
                                className="w-full rounded-xl border border-black/10 bg-white/70 px-4 py-2.5 text-sm text-ink transition-colors placeholder:text-ink/40 focus:outline-none focus:ring-2 focus:ring-ink/20 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:ring-white/20"
                            />
                        </div>

                        <div className="mb-4">
                            <span className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                                Ảnh minh họa (tối đa {MAX_FILES} ảnh, mỗi ảnh tối đa 2MB)
                            </span>
                            <div className="rounded-2xl border border-dashed border-black/20 bg-white/50 p-3.5 dark:border-white/20 dark:bg-slate-950/50">
                                <input
                                    ref={fileInputRef}
                                    id="images"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    multiple
                                    onChange={handleSelectFiles}
                                    className="sr-only"
                                />
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <label
                                        htmlFor="images"
                                        className={`inline-flex min-h-9 cursor-pointer items-center justify-center rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink ${
                                            files.length >= MAX_FILES ? "pointer-events-none opacity-50" : ""
                                        }`}
                                    >
                                        Chọn ảnh từ máy
                                    </label>
                                    <span className="text-xs opacity-70 tabular-nums">
                                        {files.length > 0
                                            ? `Đã chọn ${files.length}/${MAX_FILES} ảnh`
                                            : "Chưa chọn ảnh nào"}
                                    </span>
                                </div>

                                {previews.length > 0 && (
                                    <div className="mt-3 flex flex-wrap gap-2.5">
                                        {previews.map((item, idx) => (
                                            <div key={item.url} className="relative">
                                                <img
                                                    src={item.url}
                                                    alt={`Xem trước ảnh ${idx + 1}`}
                                                    className="h-20 w-20 rounded-xl border border-black/10 object-cover dark:border-white/15"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveFile(idx)}
                                                    aria-label={`Bỏ ảnh ${idx + 1}`}
                                                    title="Bỏ ảnh này"
                                                    className="absolute -top-1.5 -right-1.5 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-rose-600 text-white shadow-sm transition-colors hover:bg-rose-700"
                                                >
                                                    <CloseIcon className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            {errors.images && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.images}</p>}
                        </div>

                        {serverError && (
                            <p className="mb-4 rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                                {serverError}
                            </p>
                        )}

                        <Button
                            type="submit"
                            disabled={submitting}
                            className="bg-brand text-white hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink"
                        >
                            {submitting ? "Đang gửi..." : "Gửi yêu cầu"}
                        </Button>
                    </form>
                )}
            </section>

            <section className="rounded-3xl border border-black/10 bg-white p-6 shadow-xs lg:col-span-3 dark:border-white/10 dark:bg-slate-900">
                <h2 className="mb-4 text-xl font-bold tracking-tight">Yêu cầu của tôi</h2>
                {deleteError && (
                    <p className="mb-4 rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                        {deleteError}
                    </p>
                )}
                {loading ? (
                    <Spinner />
                ) : repairs.length === 0 ? (
                    <EmptyState
                        icon={<RepairIcon className="h-6 w-6" />}
                        title="Bạn chưa gửi yêu cầu nào."
                    />
                ) : (
                    <ul className="space-y-3">
                        {repairs.map((r) => (
                            <li key={r._id} className="rounded-2xl border border-black/5 bg-cream/70 p-4 dark:border-white/10 dark:bg-slate-950/60">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                        <h3 className="font-semibold">{r.title}</h3>
                                        {r.roomId?.name && (
                                            <p className="mt-0.5 text-xs opacity-65">Phòng {r.roomId.name}</p>
                                        )}
                                    </div>
                                    <Badge color={STATUS_COLORS[r.status]}>{STATUS_LABELS[r.status]}</Badge>
                                </div>
                                {r.description && <p className="mt-2 text-sm opacity-80">{r.description}</p>}
                                {r.images.length > 0 && (
                                    <div className="mt-3 flex flex-wrap gap-2">
                                        {r.images.map((src) => (
                                            <RepairThumbnail key={src} src={src} />
                                        ))}
                                    </div>
                                )}
                                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-xs opacity-60 tabular-nums">
                                        {new Date(r.createdAt).toLocaleString("vi-VN")}
                                    </p>
                                    {r.status === "new" && (
                                        <Button
                                            variant="danger"
                                            onClick={() => {
                                                setDeleteError("");
                                                setCancelling(r);
                                            }}
                                            className="min-h-8 px-3.5 py-1.5 text-xs"
                                        >
                                            Hủy yêu cầu
                                        </Button>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <Modal
                open={!!cancelling}
                title="Xác nhận hủy yêu cầu"
                onClose={() => !deleting && setCancelling(null)}
            >
                <p className="mb-5 text-sm leading-relaxed">
                    Bạn có chắc muốn hủy yêu cầu <strong>"{cancelling?.title}"</strong> không? Thao tác này không thể hoàn tác.
                </p>
                <div className="flex justify-end gap-2">
                    <Button variant="secondary" disabled={deleting} onClick={() => setCancelling(null)}>
                        Đóng
                    </Button>
                    <Button variant="danger" disabled={deleting} onClick={handleCancelConfirm}>
                        {deleting ? "Đang hủy..." : "Hủy yêu cầu"}
                    </Button>
                </div>
            </Modal>
        </div>
    );
};

export default Repairs;
