import { useState } from "react";
import api from "../services/api";
import InputField from "./InputField";
import Button from "./Button";

const validate = ({ fullName, phone, email, message }) => {
    const errors = {};
    if (!fullName.trim()) errors.fullName = "Vui lòng nhập họ tên";
    if (!/^0\d{9}$/.test(phone) || /^(\d)\1{9}$/.test(phone)) {
        errors.phone = "Số điện thoại gồm 10 số, bắt đầu bằng 0 và không được lặp cùng một số";
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Email không đúng định dạng";
    if (!message.trim()) errors.message = "Vui lòng nhập nội dung";
    return errors;
};

const empty = { fullName: "", phone: "", email: "", message: "" };

const ContactForm = ({ roomId = null }) => {
    const [form, setForm] = useState(empty);
    const [errors, setErrors] = useState({});
    const [result, setResult] = useState({ type: "", text: "" });
    const [submitting, setSubmitting] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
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
            await api("/contacts", { method: "POST", body: { ...form, roomId } });
            setForm(empty);
            setResult({ type: "ok", text: "Gửi liên hệ thành công. Chủ trọ sẽ liên lạc với bạn." });
        } catch (err) {
            setResult({ type: "error", text: err.message });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} noValidate className="w-full">
            <InputField label="Họ tên" name="fullName" value={form.fullName} onChange={handleChange} error={errors.fullName} />
            <InputField label="Số điện thoại" name="phone" value={form.phone} onChange={handleChange} error={errors.phone} />
            <InputField label="Email (không bắt buộc)" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} />
            <div className="mb-4">
                <label htmlFor="message" className="mb-1.5 block text-sm font-medium text-ink/80 dark:text-slate-200">
                    Nội dung
                </label>
                <textarea
                    id="message"
                    name="message"
                    rows="3"
                    value={form.message}
                    onChange={handleChange}
                    className={`w-full rounded-xl border bg-white/70 px-4 py-2.5 text-sm text-ink transition-colors placeholder:text-ink/40 focus:outline-none focus:ring-2 dark:bg-slate-950/70 dark:text-slate-100 ${
                        errors.message
                            ? "border-rose-500 focus:ring-rose-500/20"
                            : "border-black/10 focus:ring-ink/20 dark:border-white/10 dark:focus:ring-white/20"
                    }`}
                />
                {errors.message && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.message}</p>}
            </div>
            {result.text && (
                <p
                    className={`mb-4 rounded-2xl px-4 py-3 text-sm ${
                        result.type === "ok"
                            ? "bg-pastel-green/25 text-emerald-950 dark:bg-emerald-400/20 dark:text-emerald-200"
                            : "bg-rose-200/70 text-rose-950 dark:bg-rose-500/20 dark:text-rose-200"
                    }`}
                >
                    {result.text}
                </p>
            )}
            <Button type="submit" disabled={submitting}>
                {submitting ? "Đang gửi..." : "Gửi liên hệ"}
            </Button>
        </form>
    );
};

export default ContactForm;
