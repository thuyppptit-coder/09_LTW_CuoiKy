import { useState } from "react";
import api from "../../services/api";
import useFetch from "../../hooks/useFetch";
import InputField from "../../components/InputField";
import Button from "../../components/Button";
import Badge from "../../components/Badge";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import { RepairIcon } from "../../components/Icons";
import { STATUS_LABELS } from "../../utils/repairStatus";
import { imageUrl } from "../../utils/imageUrl";

const STATUS_COLORS = { new: "blue", in_progress: "yellow", done: "green" };
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 2 * 1024 * 1024;

const validate = ({ title }, files) => {
    const errors = {};
    if (!title.trim()) errors.title = "Vui lòng nhập tiêu đề";
    if (files.length > 3) errors.images = "Tối đa 3 ảnh";
    else if (files.some((f) => !ALLOWED_TYPES.includes(f.type))) errors.images = "Chỉ nhận ảnh JPG, PNG, WEBP";
    else if (files.some((f) => f.size > MAX_SIZE)) errors.images = "Mỗi ảnh tối đa 2MB";
    return errors;
};

const Repairs = () => {
    const { data, loading, refetch } = useFetch("/repairs/mine");
    const repairs = data?.repairs ?? [];
    const [form, setForm] = useState({ title: "", description: "" });
    const [files, setFiles] = useState([]);
    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const found = validate(form, files);
        setErrors(found);
        if (Object.keys(found).length > 0) return;

        const body = new FormData();
        body.append("title", form.title);
        body.append("description", form.description);
        files.forEach((file) => body.append("images", file));

        setSubmitting(true);
        setServerError("");
        try {
            await api("/repairs", { method: "POST", body, isFormData: true });
            setForm({ title: "", description: "" });
            setFiles([]);
            e.target.reset();
            refetch();
        } catch (err) {
            setServerError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="grid gap-6 lg:grid-cols-5 lg:items-start">
            <section className="rounded-3xl bg-cream-card p-6 lg:col-span-2 dark:bg-slate-900">
                <h2 className="mb-4 text-xl font-bold tracking-tight">Gửi yêu cầu sửa chữa</h2>
                <form onSubmit={handleSubmit} noValidate>
                    <InputField label="Tiêu đề" name="title" value={form.title} onChange={handleChange} error={errors.title} />

                    <div className="mb-4">
                        <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                            Mô tả
                        </label>
                        <textarea
                            id="description"
                            name="description"
                            rows="3"
                            value={form.description}
                            onChange={handleChange}
                            className="w-full rounded-xl border border-black/10 bg-white/70 px-4 py-2.5 text-sm text-ink transition-colors placeholder:text-ink/40 focus:outline-none focus:ring-2 focus:ring-ink/20 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:ring-white/20"
                        />
                    </div>

                    <div className="mb-4">
                        <label htmlFor="images" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                            Ảnh (tối đa 3, mỗi ảnh 2MB)
                        </label>
                        <div className="rounded-2xl border border-dashed border-black/20 bg-white/50 p-3 dark:border-white/20 dark:bg-slate-950/50">
                            <input
                                id="images"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                multiple
                                onChange={(e) => setFiles(Array.from(e.target.files))}
                                className="block w-full text-xs text-ink/75 file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-2 file:text-xs file:font-medium file:text-white hover:file:opacity-85 dark:text-slate-300 dark:file:bg-cream dark:file:text-ink"
                            />
                            {files.length > 0 && (
                                <p className="mt-2 text-xs opacity-70">Đã chọn {files.length} ảnh</p>
                            )}
                        </div>
                        {errors.images && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.images}</p>}
                    </div>

                    {serverError && (
                        <p className="mb-4 rounded-2xl bg-rose-200/70 px-4 py-3 text-sm text-rose-950 dark:bg-rose-500/20 dark:text-rose-200">
                            {serverError}
                        </p>
                    )}

                    <Button type="submit" disabled={submitting}>
                        {submitting ? "Đang gửi..." : "Gửi yêu cầu"}
                    </Button>
                </form>
            </section>

            <section className="rounded-3xl bg-cream-card p-6 lg:col-span-3 dark:bg-slate-900">
                <h2 className="mb-4 text-xl font-bold tracking-tight">Yêu cầu của tôi</h2>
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
                            <li key={r._id} className="rounded-2xl bg-cream/80 p-4 dark:bg-slate-950/60">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <h3 className="font-semibold">{r.title}</h3>
                                    <Badge color={STATUS_COLORS[r.status]}>{STATUS_LABELS[r.status]}</Badge>
                                </div>
                                {r.description && <p className="mt-2 text-sm opacity-80">{r.description}</p>}
                                {r.images.length > 0 && (
                                    <div className="mt-3 flex flex-wrap gap-2">
                                        {r.images.map((src) => (
                                            <img
                                                key={src}
                                                src={imageUrl(src)}
                                                alt="Ảnh sự cố"
                                                className="h-20 w-20 rounded-xl object-cover"
                                            />
                                        ))}
                                    </div>
                                )}
                                <p className="mt-3 text-xs opacity-60 tabular-nums">
                                    {new Date(r.createdAt).toLocaleString("vi-VN")}
                                </p>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
};

export default Repairs;
