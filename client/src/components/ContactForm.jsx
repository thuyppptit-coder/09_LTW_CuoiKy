import { useState } from "react";
import api from "../services/api";
import Button from "./Button";
import InputField from "./InputField";

const CALL_SLOTS = [
    "Linh hoạt (bất kỳ lúc nào)",
    "Buổi sáng (8h – 12h)",
    "Buổi chiều (13h – 17h)",
    "Buổi tối (18h – 21h)",
];

const validate = ({ fullName, phone, email, message }) => {
    const errors = {};
    if (!fullName.trim()) errors.fullName = "Vui lòng nhập họ tên";
    const digits = phone.replace(/\s+/g, "");
    if (!digits) errors.phone = "Vui lòng nhập số điện thoại";
    else if (!/^0\d{9}$/.test(digits) || /^0(\d)\1{8}$/.test(digits)) {
        errors.phone = "Số điện thoại phải gồm 10 số, bắt đầu bằng 0";
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Email không đúng định dạng";
    if (!message.trim()) errors.message = "Vui lòng nhập nội dung";
    return errors;
};

const empty = {
    fullName: "",
    phone: "",
    email: "",
    preferredTime: CALL_SLOTS[0],
    hasZalo: true,
    message: "",
};

const ContactForm = ({ roomId = null, defaultMessage = "" }) => {
    const [form, setForm] = useState({ ...empty, message: defaultMessage });
    const [errors, setErrors] = useState({});
    const [result, setResult] = useState({ type: "", text: "" });
    const [submitting, setSubmitting] = useState(false);

    const handleChange = (e) => {
        const { name, type, value, checked } = e.target;
        setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
        setErrors((prev) => ({ ...prev, [name]: undefined }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const found = validate(form);
        setErrors(found);
        if (Object.keys(found).length > 0) return;

        setSubmitting(true);
        setResult({ type: "", text: "" });
        try {
            const note = `[Giờ tiện nghe máy: ${form.preferredTime} | Zalo: ${form.hasZalo ? "Có dùng Zalo số này" : "Gọi trực tiếp"}]`;
            const composedMessage = `${form.message.trim()}\n${note}`;

            await api("/contacts", {
                method: "POST",
                body: {
                    fullName: form.fullName.trim(),
                    phone: form.phone.replace(/\s+/g, ""),
                    email: form.email.trim(),
                    message: composedMessage,
                    roomId,
                },
            });
            setForm(empty);
            setResult({ type: "ok", text: "Gửi liên hệ thành công. Chúng tôi sẽ liên lạc lại với bạn đúng khung giờ đã chọn." });
        } catch (err) {
            setResult({ type: "error", text: err.message });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} noValidate className="w-full">
            <InputField label="Họ tên" name="fullName" placeholder="Nguyễn Văn A" value={form.fullName} onChange={handleChange} error={errors.fullName} />
            <InputField label="Số điện thoại" name="phone" placeholder="09xxxxxxxx" value={form.phone} onChange={handleChange} error={errors.phone} />
            <InputField label="Email (không bắt buộc)" name="email" type="email" placeholder="example@gmail.com" value={form.email} onChange={handleChange} error={errors.email} />

            <div className="mb-4 grid gap-4 sm:grid-cols-2 sm:items-end">
                <div>
                    <label htmlFor="preferredTime" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                        Khung giờ tiện nghe máy
                    </label>
                    <select
                        id="preferredTime"
                        name="preferredTime"
                        value={form.preferredTime}
                        onChange={handleChange}
                        className="min-h-10 w-full rounded-xl border border-black/10 bg-white/80 px-3.5 py-2 text-sm text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-brand/25 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-100"
                    >
                        {CALL_SLOTS.map((slot) => (
                            <option key={slot} value={slot}>{slot}</option>
                        ))}
                    </select>
                </div>

                <label className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-xl border border-black/10 bg-white/60 px-3.5 py-2 text-sm text-ink dark:border-white/10 dark:bg-slate-950/60 dark:text-slate-200">
                    <input
                        type="checkbox"
                        name="hasZalo"
                        checked={form.hasZalo}
                        onChange={handleChange}
                        className="h-4 w-4 accent-brand"
                    />
                    <span>Số này có dùng Zalo</span>
                </label>
            </div>

            <div className="mb-4">
                <label htmlFor="message" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                    Nội dung
                </label>
                <textarea
                    id="message"
                    name="message"
                    rows="3"
                    placeholder="Ví dụ: Mình muốn hẹn xem phòng vào 17h thứ Bảy, cần hỏi thêm về chỗ để xe..."
                    value={form.message}
                    onChange={handleChange}
                    className={`w-full rounded-xl border bg-white/80 px-4 py-2.5 text-sm text-ink transition-colors placeholder:text-ink/40 focus:outline-none focus:ring-2 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                        errors.message
                            ? "border-rose-500 focus:ring-rose-500/20"
                            : "border-black/10 focus:ring-brand/25 dark:border-white/10 dark:focus:ring-white/20"
                    }`}
                />
                {errors.message && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.message}</p>}
            </div>

            {result.text && (
                <p
                    className={`mb-4 rounded-2xl px-4 py-3 text-sm ${
                        result.type === "ok"
                            ? "bg-emerald-100 text-emerald-950 dark:bg-emerald-500/20 dark:text-emerald-200"
                            : "bg-rose-200/70 text-rose-950 dark:bg-rose-500/20 dark:text-rose-200"
                    }`}
                >
                    {result.text}
                </p>
            )}
            <Button type="submit" disabled={submitting} className="bg-brand text-white hover:bg-brand-hover dark:bg-emerald-500 dark:text-ink">
                {submitting ? "Đang gửi..." : "Gửi liên hệ"}
            </Button>
        </form>
    );
};

export default ContactForm;
